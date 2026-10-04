/** Shared primitives: no Bun-, Node-, React- or model-specific imports. */
export type Result<T, E = Error> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export interface TextStore {
  read(path: string): Promise<string>;
  write(path: string, value: string): Promise<void>;
}

export const loadText = (path: string, store: TextStore) => store.read(path);
export const saveText = (path: string, value: string, store: TextStore) => store.write(path, value);
export async function loadJSON<T = unknown>(path: string, store: TextStore): Promise<T> {
  return JSON.parse(await store.read(path)) as T;
}
export async function saveJSON(path: string, value: unknown, store: TextStore): Promise<void> {
  const json = JSON.stringify(value);
  if (json === undefined) throw new TypeError("value cannot be serialized as JSON");
  await store.write(path, json);
}

export function safeParseJSON<T = unknown>(source: string): Result<T, SyntaxError> {
  try { return ok(JSON.parse(source) as T); }
  catch (error) { return err(error as SyntaxError); }
}

export interface RetryOptions {
  attempts?: number;
  delayMs?: number;
  factor?: number;
  signal?: AbortSignal;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
}

export function sleep(milliseconds: number, signal?: AbortSignal): Promise<void> {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) {
    throw new RangeError("milliseconds must be finite and nonnegative");
  }
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const onAbort = () => { clearTimeout(timer); reject(signal?.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", onAbort); resolve(); }, milliseconds);
    signal?.addEventListener("abort", onAbort, { once: true });
    if (signal?.aborted) onAbort();
  });
}

export async function retry<T>(
  operation: (attempt: number) => Promise<T> | T,
  { attempts = 3, delayMs = 100, factor = 2, signal, shouldRetry }: RetryOptions = {},
): Promise<T> {
  if (!Number.isSafeInteger(attempts) || attempts < 1) throw new RangeError("attempts must be positive");
  if (!Number.isFinite(delayMs) || delayMs < 0 || !Number.isFinite(factor) || factor < 1) {
    throw new RangeError("delayMs must be nonnegative and factor >= 1");
  }
  for (let attempt = 1; attempt <= attempts; attempt++) {
    signal?.throwIfAborted();
    try { return await operation(attempt); }
    catch (error) {
      signal?.throwIfAborted();
      if (attempt === attempts || shouldRetry?.(error, attempt) === false) throw error;
      await sleep(delayMs * factor ** (attempt - 1), signal);
    }
  }
  throw new Error("unreachable");
}

export class HttpError extends Error {
  readonly status: number;
  readonly body: string;
  constructor(status: number, body: string) {
    super(`HTTP ${status}`);
    this.name = "HttpError";
    this.status = status;
    this.body = body;
  }
}

export interface HttpClientOptions {
  baseURL: string;
  fetch?: typeof globalThis.fetch;
  headers?: HeadersInit;
}

/** No implicit auth, notifications, or automatic retry of writes. */
export function createHttpClient({ baseURL, fetch: fetcher = globalThis.fetch, headers }: HttpClientOptions) {
  const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const url = new URL(path, baseURL).toString();
    const merged = new Headers(headers);
    new Headers(init.headers).forEach((value, name) => merged.set(name, value));
    const response = await fetcher(url, { ...init, headers: merged });
    if (!response.ok) throw new HttpError(response.status, await response.text());
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  };
  return {
    request,
    get: <T>(path: string, init?: RequestInit) => request<T>(path, { ...init, method: "GET" }),
    post: <T>(path: string, value: unknown, init?: RequestInit) => {
      const h = new Headers(init?.headers);
      h.set("Content-Type", "application/json");
      return request<T>(path, { ...init, method: "POST", headers: h, body: JSON.stringify(value) });
    },
  };
}

export interface SSEEvent { data: string; event?: string; id?: string; retry?: number }

/** Incremental Event Stream parser: handles split UTF-8, CRLF, multiline data and trailing frames. */
export class SSEDecoder {
  private decoder = new TextDecoder();
  private buffer = "";
  private data: string[] = [];
  private event?: string;
  private id?: string;
  private retryMs?: number;

  push(chunk: Uint8Array, final = false): SSEEvent[] {
    this.buffer += this.decoder.decode(chunk, { stream: !final });
    const output: SSEEvent[] = [];
    let offset = 0;
    for (let i = 0; i < this.buffer.length; i++) {
      if (this.buffer[i] !== "\n" && this.buffer[i] !== "\r") continue;
      if (this.buffer[i] === "\r" && i === this.buffer.length - 1 && !final) break;
      const line = this.buffer.slice(offset, i);
      if (this.buffer[i] === "\r" && this.buffer[i + 1] === "\n") i++;
      offset = i + 1;
      this.line(line, output);
    }
    this.buffer = this.buffer.slice(offset);
    if (final) {
      if (this.buffer) this.line(this.buffer, output);
      this.line("", output);
      this.buffer = "";
    }
    return output;
  }

  private line(line: string, output: SSEEvent[]) {
    if (line === "") {
      if (this.data.length) {
        output.push({ data: this.data.join("\n"), ...(this.event ? { event: this.event } : {}),
          ...(this.id !== undefined ? { id: this.id } : {}),
          ...(this.retryMs !== undefined ? { retry: this.retryMs } : {}) });
      }
      this.data = []; this.event = undefined; this.retryMs = undefined;
      return;
    }
    if (line.startsWith(":")) return;
    const colon = line.indexOf(":");
    const name = colon < 0 ? line : line.slice(0, colon);
    let value = colon < 0 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (name === "data") this.data.push(value);
    else if (name === "event") this.event = value;
    else if (name === "id" && !value.includes("\0")) this.id = value;
    else if (name === "retry" && /^\d+$/.test(value)) this.retryMs = Number(value);
  }
}

export async function* readSSEStream(response: Response): AsyncGenerator<SSEEvent> {
  if (!response.ok) throw new HttpError(response.status, await response.text());
  if (!response.body) throw new Error("response has no stream body");
  const reader = response.body.getReader();
  const decoder = new SSEDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      for (const event of decoder.push(value ?? new Uint8Array(), done)) yield event;
      if (done) break;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
