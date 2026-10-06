import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const configured_directory = process.env.SINDREJS_DATA_DIR?.trim();
export const storage_directory = resolve(configured_directory || tmpdir());
export const storage_path = (name: string) => join(storage_directory, name);
