export type LoadSource = string | URL | Blob | Response | FileSystemFileHandle;
export type SaveDestination = string | FileSystemFileHandle;
export type FileInput = string | Iterable<File>;
export interface LoadOptions { signal?: AbortSignal; as?: "auto" | "bytes"; resourcePath?: string }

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

function extension(name: string): string {
  return /\.([a-z0-9]+)$/i.exec(name.split(/[?#]/, 1)[0] ?? "")?.[1]?.toLowerCase() ?? "";
}

const imageTypes: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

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
export async function load<T = unknown>(source: LoadSource, options: LoadOptions = {}): Promise<T> {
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
      return load<T>(response, options);
    }
    if (!isServer()) throw new TypeError("Browser local files require File or FileSystemFileHandle");
    name = address;
    const { readFile } = await import("node:fs/promises");
    bytes = new Uint8Array(await readFile(await pathOf(source)));
  }
  options.signal?.throwIfAborted();
  if (options.as === "bytes") return bytes as T;
  const ext = extension(name) || Object.keys(imageTypes).find((suffix) => imageTypes[suffix] === mime) || "";
  if (ext in imageTypes && typeof globalThis.createImageBitmap === "function") {
    return await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: mime || imageTypes[ext] })) as T;
  }
  if (ext === "glb" || ext === "gltf") {
    const { get_gltf } = await import("../utils_3d/algorithms.js");
    const resourcePath = options.resourcePath ?? (isWebURL(name) ? new URL(".", name).href : "");
    return await get_gltf(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, resourcePath) as T;
  }
  if (ext === "ply" || ext === "stl") {
    const { get_ply, get_stl } = await import("../utils_3d/algorithms.js");
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    return await (ext === "ply" ? get_ply(buffer) : get_stl(buffer)) as T;
  }
  if (ext === "obj") {
    const { get_obj } = await import("../utils_3d/algorithms.js");
    return await get_obj(new TextDecoder().decode(bytes)) as T;
  }
  if (ext === "onnx") {
    if (isServer()) {
      const modulePath = "../ai/onnx/node.js";
      const { createNodeOnnxRunner } = await import(modulePath) as typeof import("../ai/onnx/node.js");
      return await createNodeOnnxRunner(bytes) as T;
    }
    const { createWebOnnxRunner } = await import("../ai/onnx/web.js");
    return await createWebOnnxRunner(bytes) as T;
  }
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
  const ext = extension(name);
  let bytes: Uint8Array;
  if (value instanceof Uint8Array) bytes = value;
  else if (value instanceof ArrayBuffer) bytes = new Uint8Array(value);
  else if (value instanceof Blob) bytes = new Uint8Array(await value.arrayBuffer());
  else if (ext in imageTypes && isBitmap(value)) {
    const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(value.width, value.height) :
      typeof document !== "undefined" ? document.createElement("canvas") : undefined;
    if (!canvas) throw new TypeError("ImageBitmap encoding requires Canvas support");
    canvas.width = value.width;
    canvas.height = value.height;
    canvas.getContext("2d")?.drawImage(value, 0, 0);
    const blob = await canvasBlob(canvas, imageTypes[ext]);
    bytes = new Uint8Array(await blob.arrayBuffer());
  } else if (ext in imageTypes && isCanvasImage(value)) {
    const mime = imageTypes[ext];
    const blob = await canvasBlob(value, mime);
    bytes = new Uint8Array(await blob.arrayBuffer());
  } else if (["glb", "gltf", "ply", "stl", "obj"].includes(ext)) {
    const { Object3D, BufferGeometry, Mesh } = await import("three");
    const candidate = value instanceof Object3D || value instanceof BufferGeometry ? value : typeof value === "object" && value !== null && "scene" in value ? value.scene : undefined;
    const object = candidate instanceof BufferGeometry ? new Mesh(candidate) : candidate;
    if (!(object instanceof Object3D)) throw new TypeError("3D save requires a Three.js Object3D, BufferGeometry or GLTF result");
    let output: ArrayBuffer | string | object;
    if (ext === "glb" || ext === "gltf") {
      const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js");
      const animations = typeof value === "object" && value !== null && "animations" in value ? value.animations : undefined;
      output = await withFileReader(() => new GLTFExporter().parseAsync(object, {
        binary: ext === "glb", embedImages: true,
        ...(Array.isArray(animations) ? { animations } : {}),
      }));
    } else if (ext === "ply") {
      const { PLYExporter } = await import("three/addons/exporters/PLYExporter.js");
      // Runtime callback is optional; omitting it avoids requestAnimationFrame in Node.
      const ply = new PLYExporter().parse(object, undefined!, { binary: true });
      if (ply === null) throw new TypeError("PLY export requires a mesh or point cloud");
      output = ply;
    } else if (ext === "stl") {
      const { STLExporter } = await import("three/addons/exporters/STLExporter.js");
      output = new STLExporter().parse(object, { binary: true });
    } else {
      const { OBJExporter } = await import("three/addons/exporters/OBJExporter.js");
      output = new OBJExporter().parse(object);
    }
    bytes = output instanceof ArrayBuffer ? new Uint8Array(output) : ArrayBuffer.isView(output) ?
      new Uint8Array(output.buffer, output.byteOffset, output.byteLength) :
      new TextEncoder().encode(typeof output === "string" ? output : JSON.stringify(output));
  }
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

function isCanvasImage(value: unknown): value is HTMLCanvasElement | OffscreenCanvas {
  return typeof value === "object" && value !== null &&
    ((typeof HTMLCanvasElement !== "undefined" && value instanceof HTMLCanvasElement) ||
     (typeof OffscreenCanvas !== "undefined" && value instanceof OffscreenCanvas));
}

function isBitmap(value: unknown): value is ImageBitmap {
  return typeof ImageBitmap !== "undefined" && value instanceof ImageBitmap;
}

function canvasBlob(canvas: HTMLCanvasElement | OffscreenCanvas, mime: string): Promise<Blob> {
  return "convertToBlob" in canvas ? canvas.convertToBlob({ type: mime }) :
    new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Image encoding failed")), mime));
}

let fileReaderUsers = 0;
let installedFileReader: typeof FileReader | undefined;

/** Three.js GLTFExporter uses FileReader even for a texture-free Node mesh. */
async function withFileReader<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof FileReader !== "undefined" && FileReader !== installedFileReader) return operation();
  class NodeFileReader {
    result: ArrayBuffer | string | null = null;
    onloadend: ((event: Event) => void) | null = null;
    onerror: ((event: Event) => void) | null = null;
    readAsArrayBuffer(blob: Blob) { void this.read(blob, false); }
    readAsDataURL(blob: Blob) { void this.read(blob, true); }
    private async read(blob: Blob, dataURL: boolean) {
      try {
        const buffer = await blob.arrayBuffer();
        this.result = dataURL ? `data:${blob.type || "application/octet-stream"};base64,${Buffer.from(buffer).toString("base64")}` : buffer;
        this.onloadend?.(new Event("loadend"));
      } catch {
        this.onerror?.(new Event("error"));
        this.onloadend?.(new Event("loadend"));
      }
    }
  }
  if (!fileReaderUsers++) {
    installedFileReader = NodeFileReader as unknown as typeof FileReader;
    Object.defineProperty(globalThis, "FileReader", { value: installedFileReader, configurable: true });
  }
  try { return await operation(); }
  finally {
    if (!--fileReaderUsers) {
      if (globalThis.FileReader === installedFileReader) Reflect.deleteProperty(globalThis, "FileReader");
      installedFileReader = undefined;
    }
  }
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
