import axios, { type AxiosAdapter, type AxiosInstance, type AxiosRequestConfig } from "axios";
import type { Logger } from "pino";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
    options?: ErrorOptions,
    readonly headers: Readonly<Record<string, string>> = {},
  ) {
    super(`HTTP ${status}`, options);
    this.name = "HttpError";
  }
}

export interface HttpClientOptions {
  baseURL: string;
  headers?: AxiosRequestConfig["headers"];
  timeout?: number;
  adapter?: AxiosAdapter;
  logger?: Pick<Logger, "debug" | "error">;
  onError?: (error: HttpError) => void | Promise<void>;
}

export interface JsonRequestOptions { maxBytes?: number }
export type JsonRequestResult<T> =
  | { ok: true; value: T; bytes: number }
  | { ok: false; status: 400 | 413; error: string; bytes: number };

/** Read and parse a JSON Request with a UTF-8 byte limit before parsing. */
export async function read_json_request<T = unknown>(
  request: Request, { maxBytes = 1_000_000 }: JsonRequestOptions = {},
): Promise<JsonRequestResult<T>> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) throw new RangeError("maxBytes must be a non-negative safe integer");
  const raw = await request.text();
  const bytes = new TextEncoder().encode(raw).byteLength;
  if (bytes > maxBytes) return { ok: false, status: 413, error: `Request body exceeds ${maxBytes} bytes`, bytes };
  try { return { ok: true, value: JSON.parse(raw) as T, bytes }; }
  catch { return { ok: false, status: 400, error: "Request body must be valid JSON", bytes }; }
}

function responseHeaders(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key.toLowerCase(), Array.isArray(item) ? item.join(", ") : String(item),
  ]));
}

function responseBody(value: unknown): string {
  if (typeof value === "string") return value;
  try { return JSON.stringify(value) ?? ""; }
  catch {
    try { return String(value); }
    catch { return "<unserializable response>"; }
  }
}

/** Axios instance plus data-only helpers; instance exposes interceptors and Axios configuration. */
export function get_http_client({ baseURL, headers, timeout, adapter, logger, onError }: HttpClientOptions) {
  const instance: AxiosInstance = axios.create({ baseURL, headers, timeout, adapter });
  const request = async <T>(path: string, config: AxiosRequestConfig = {}): Promise<T> => {
    const logPath = path.split(/[?#]/, 1)[0];
    try {
      const response = await instance.request<T>({ ...config, url: path });
      logger?.debug({ method: config.method ?? "GET", path: logPath, status: response.status }, "HTTP request completed");
      return response.status === 204 ? undefined as T : response.data;
    } catch (reason) {
      if (axios.isAxiosError(reason) && reason.response) {
        const body = responseBody(reason.response.data);
        logger?.error({ method: config.method ?? "GET", path: logPath, status: reason.response.status }, "HTTP request failed");
        const error = new HttpError(reason.response.status, body ?? "", { cause: reason }, responseHeaders(reason.response.headers));
        try { await onError?.(error); }
        catch (callbackError) { logger?.error({ method: config.method ?? "GET", path: logPath, callbackError }, "HTTP error callback failed"); }
        throw error;
      }
      logger?.error({ method: config.method ?? "GET", path: logPath,
        code: axios.isAxiosError(reason) ? reason.code : undefined }, "HTTP request failed");
      throw reason;
    }
  };
  return {
    instance,
    request,
    get: <T>(path: string, config?: AxiosRequestConfig) => request<T>(path, { ...config, method: "GET" }),
    post: <T>(path: string, value?: unknown, config: AxiosRequestConfig = {}) => {
      const next = { ...config, method: "POST" as const };
      if (value !== undefined || !("data" in config)) next.data = value;
      return request<T>(path, next);
    },
    delete: <T>(path: string, config?: AxiosRequestConfig) => request<T>(path, { ...config, method: "DELETE" }),
  };
}
