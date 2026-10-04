import { readFile, writeFile } from "node:fs/promises";
import type { TextStore } from "./index.js";

/** Plain UTF-8 file store; parent directories must already exist. */
export function nodeFileStore(): TextStore {
  return {
    read: (path) => readFile(path, "utf8"),
    write: (path, value) => writeFile(path, value, "utf8"),
  };
}
