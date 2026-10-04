export type LoadSource = string | URL | Blob | Response | FileSystemFileHandle;
export type SaveDestination = string | FileSystemFileHandle;
export type FileInput = string | Iterable<File>;

const textExtensions = /\.(?:txt|md|csv|tsv|html?|xml|ya?ml|svg|css|[cm]?[jt]sx?)$/i;
const isServer = () => typeof process !== "undefined" && !!process.versions?.node;
const isWebURL = (value: string) => /^https?:\/\//i.test(value);
const isHandle = (value: unknown): value is FileSystemFileHandle =>
  typeof value === "object" && value !== null && "getFile" in value && "createWritable" in value;

function kind(name: string, mime = ""): "json" | "text" | "binary" {
  const path = name.split(/[?#]/, 1)[0] ?? "";
  if (/\.json$/i.test(path) || /\b(?:application\/json|\w+\/\w+\+json)\b/i.test(mime)) return "json";
  if (textExtensions.test(path) || /^text\//i.test(mime)) return "text";
  return "binary";
}

async function pathOf(value: string | URL): Promise<string> {
  if (value instanceof URL || value.startsWith("file://")) {
    const url = value instanceof URL ? value : new URL(value);
    if (url.protocol !== "file:") throw new TypeError("Only file: URLs are local paths");
    const { fileURLToPath } = await import("node:url");
    return fileURLToPath(url);
  }
  return value;
}

/** JSON and text are decoded automatically by extension or MIME type; other files return bytes. */
export async function load<T = unknown>(source: LoadSource, options: { signal?: AbortSignal } = {}): Promise<T> {
  let bytes: Uint8Array;
  let name = "";
  let mime = "";
  if (isHandle(source)) source = await source.getFile();
  if (source instanceof Response) {
    if (!source.ok) throw new Error(`HTTP ${source.status}: ${await source.text()}`);
    name = source.url;
    mime = source.headers.get("content-type") ?? "";
    bytes = new Uint8Array(await source.arrayBuffer());
  } else if (source instanceof Blob) {
    name = "name" in source ? String(source.name) : "";
    mime = source.type;
    bytes = new Uint8Array(await source.arrayBuffer());
  } else {
    const address = source instanceof URL ? source.href : source;
    if (isWebURL(address) || (!isServer() && !(source instanceof URL && source.protocol === "file:"))) {
      const response = await fetch(address, { signal: options.signal });
      return load<T>(response);
    }
    if (!isServer()) throw new TypeError("Browser local files require File or FileSystemFileHandle");
    name = address;
    const { readFile } = await import("node:fs/promises");
    bytes = await readFile(await pathOf(source));
  }
  options.signal?.throwIfAborted();
  switch (kind(name, mime)) {
    case "json": return JSON.parse(new TextDecoder().decode(bytes)) as T;
    case "text": return new TextDecoder().decode(bytes) as T;
    default: return bytes as T;
  }
}

/** Local Node/Bun path or browser File System Access handle; creates parent directories on the server. */
export async function save(destination: SaveDestination, value: unknown): Promise<void> {
  const name = typeof destination === "string" ? destination : destination.name;
  const format = kind(name);
  let bytes: Uint8Array;
  if (value instanceof Uint8Array) bytes = value;
  else if (value instanceof ArrayBuffer) bytes = new Uint8Array(value);
  else if (value instanceof Blob) bytes = new Uint8Array(await value.arrayBuffer());
  else if (format === "json") {
    const json = JSON.stringify(value);
    if (json === undefined) throw new TypeError("value cannot be serialized as JSON");
    bytes = new TextEncoder().encode(json);
  } else if (typeof value === "string") bytes = new TextEncoder().encode(value);
  else throw new TypeError("Text files require a string; binary files require bytes or Blob");

  if (typeof destination !== "string") {
    const writer = await destination.createWritable();
    try { await writer.write(bytes as Uint8Array<ArrayBuffer>); await writer.close(); }
    catch (reason) { await writer.abort().catch(() => undefined); throw reason; }
    return;
  }
  if (isWebURL(destination)) throw new TypeError("Remote writes require uploadFile or an application API");
  if (!isServer()) throw new TypeError("Browser save requires a FileSystemFileHandle");
  const [{ mkdir, writeFile }, { dirname }] = await Promise.all([
    import("node:fs/promises"), import("node:path"),
  ]);
  const path = await pathOf(destination);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
}

function archiveName(name: string): string {
  const normalized = name.replaceAll("\\", "/").replace(/^\/+/, "");
  if (!normalized || normalized.split("/").some((part) => part === ".." || part === "")) {
    throw new TypeError(`Invalid archive name: ${name}`);
  }
  return normalized;
}

/** ZIP output is held in memory. Symlinks are skipped for local directories. */
export async function zipFolder(folder: FileInput): Promise<Uint8Array> {
  const files: Record<string, Uint8Array> = Object.create(null);
  if (typeof folder === "string") {
    if (!isServer()) throw new TypeError("Browser folders require an iterable of File objects");
    const [{ readdir, readFile, lstat }, { join, relative, sep }] = await Promise.all([
      import("node:fs/promises"), import("node:path"),
    ]);
    if (!(await lstat(folder)).isDirectory()) throw new TypeError("folder must be a directory");
    async function walk(current: string): Promise<void> {
      const entries = await readdir(current, { withFileTypes: true });
      if (!entries.length && current !== folder) {
        files[archiveName(relative(folder as string, current).split(sep).join("/")) + "/"] = new Uint8Array();
      }
      for (const entry of entries) {
        const path = join(current, entry.name);
        if (entry.isSymbolicLink()) continue;
        if (entry.isDirectory()) await walk(path);
        else if (entry.isFile()) files[archiveName(relative(folder as string, path).split(sep).join("/"))] = await readFile(path);
      }
    }
    await walk(folder);
  } else {
    for (const file of folder) {
      const name = archiveName(file.webkitRelativePath || file.name);
      if (Object.hasOwn(files, name)) throw new TypeError(`Duplicate archive name: ${name}`);
      files[name] = new Uint8Array(await file.arrayBuffer());
    }
  }
  const { zip } = await import("fflate");
  return new Promise<Uint8Array>((resolve, reject) => {
    zip(files, { level: 6 }, (reason, data) => reason ? reject(reason) : resolve(data));
  });
}
