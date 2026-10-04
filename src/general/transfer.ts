import { zipFolder, type FileInput } from "./io.js";
import axios, { AxiosHeaders, type AxiosAdapter, type AxiosInstance } from "axios";

export interface TransferOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
  client?: AxiosInstance;
  adapter?: AxiosAdapter;
}

export interface DownloadedFile {
  name: string;
  data: Uint8Array;
  contentType: string;
}

function filename(url: string): string {
  const name = new URL(url, "https://local.invalid").pathname.split("/").pop() || "download";
  try { return decodeURIComponent(name); } catch { return name; }
}

export async function downloadFile(url: string, options: TransferOptions = {}): Promise<DownloadedFile> {
  const response = await (options.client ?? axios).get<ArrayBuffer | Uint8Array>(url, {
    headers: options.headers, signal: options.signal, adapter: options.adapter, responseType: "arraybuffer",
  });
  return {
    name: filename(url),
    contentType: String(response.headers["content-type"] ?? "application/octet-stream"),
    data: new Uint8Array(response.data),
  };
}

/** Bounded parallelism with stable result order. */
export async function downloadFiles(
  urls: readonly string[], options: TransferOptions & { concurrency?: number } = {},
): Promise<DownloadedFile[]> {
  const { concurrency = 3 } = options;
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) throw new RangeError("concurrency must be positive");
  const results = new Array<DownloadedFile>(urls.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, async () => {
    while (next < urls.length) {
      const index = next++;
      results[index] = await downloadFile(urls[index]!, options);
    }
  }));
  return results;
}

export async function uploadFile<T = unknown>(
  url: string, file: File | Blob | Uint8Array | string,
  options: TransferOptions & { fieldName?: string; filename?: string; fields?: Record<string, string> } = {},
): Promise<T> {
  const name = options.filename ?? (typeof file === "string"
    ? file.replaceAll("\\", "/").split("/").pop() || "file"
    : "name" in file ? String(file.name) : "file");
  let blob: Blob;
  if (typeof file === "string") {
    if (typeof process === "undefined" || !process.versions?.node) {
      throw new TypeError("Browser uploads require File, Blob or bytes");
    }
    const { readFile } = await import("node:fs/promises");
    blob = new Blob([await readFile(file)]);
  } else blob = file instanceof Blob ? file : new Blob([file as Uint8Array<ArrayBuffer>]);
  const form = new FormData();
  for (const [key, value] of Object.entries(options.fields ?? {})) form.append(key, value);
  form.append(options.fieldName ?? "file", blob, name);
  const headers = AxiosHeaders.from(options.headers);
  headers.delete("content-type"); // Axios sets the multipart boundary for this runtime.
  const response = await (options.client ?? axios).post<T>(url, form, { headers, signal: options.signal, adapter: options.adapter });
  if (response.status === 204) return undefined as T;
  return response.data;
}

export async function uploadZip<T = unknown>(
  url: string, input: FileInput | Blob | Uint8Array,
  options: TransferOptions & { fieldName?: string; filename?: string; fields?: Record<string, string> } = {},
): Promise<T> {
  if (input instanceof Blob || input instanceof Uint8Array) {
    return uploadFile<T>(url, input, { ...options, filename: options.filename ?? ("name" in input ? String(input.name) : "archive.zip") });
  }
  if (typeof input === "string") {
    if (typeof process === "undefined" || !process.versions?.node) throw new TypeError("Browser folders require File objects");
    const { lstat } = await import("node:fs/promises");
    if ((await lstat(input)).isFile()) {
      if (!/\.zip$/i.test(input)) throw new TypeError("Existing archive must end in .zip");
      return uploadFile<T>(url, input, options);
    }
  }
  const data = await zipFolder(input);
  return uploadFile<T>(url, new Blob([data as Uint8Array<ArrayBuffer>], { type: "application/zip" }), {
    ...options, filename: options.filename ?? "archive.zip",
  });
}
