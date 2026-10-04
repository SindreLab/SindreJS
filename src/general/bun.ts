import type { TextStore } from "./index.js";

/** Bun-only plain UTF-8 file store; parent directories must already exist. */
export function bunFileStore(): TextStore {
  return {
    read: (path) => Bun.file(path).text(),
    write: async (path, value) => { await Bun.write(path, value); },
  };
}
