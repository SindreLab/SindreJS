import { save, type SaveDestination } from "./io.js";

export interface FilePickerType {
  description?: string;
  accept: Record<string, string[]>;
}

export interface SavePickerOptions {
  suggestedName: string;
  types?: FilePickerType[];
}

type SavePicker = (options?: SavePickerOptions) => Promise<FileSystemFileHandle>;
export type SaveFileWriter = (value: unknown, destination: SaveDestination) => Promise<void>;

/** Downloads browser-owned data without requiring the File System Access API. */
export function download_blob(value: BlobPart | Blob, filename: string, type = "application/octet-stream"): void {
  if (typeof document === "undefined" || typeof URL.createObjectURL !== "function") {
    throw new Error("Browser download is unavailable");
  }
  const blob = value instanceof Blob ? value : new Blob([value], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Opens the browser save picker and writes through the same general save adapter. */
export async function save_file_with_picker(value: unknown, options: SavePickerOptions, writer: SaveFileWriter = save): Promise<void> {
  const picker = (globalThis as typeof globalThis & { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  if (!picker) throw new Error("File System Access save picker is unavailable");
  const handle = await picker(options);
  await writer(value, handle as SaveDestination);
}
