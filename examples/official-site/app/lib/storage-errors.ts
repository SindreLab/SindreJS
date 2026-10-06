import { load, save } from "sindrejs/general";

export function is_missing_file(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === "ENOENT";
}

export async function load_optional<T>(path: string, is_valid: (value: unknown) => value is T): Promise<T | null> {
  try {
    const value = await load<unknown>(path);
    if (!is_valid(value)) throw new TypeError("存储数据格式无效");
    return value;
  } catch (error) {
    if (is_missing_file(error)) return null;
    throw error;
  }
}

export async function load_or_seed<T>(path: string, create_seed: () => T, is_valid: (value: unknown) => value is T) {
  try {
    const value = await load<unknown>(path);
    if (!is_valid(value)) throw new TypeError("存储数据格式无效");
    return value;
  } catch (error) {
    if (!is_missing_file(error)) throw error;
    const seed = create_seed();
    await save(seed, path);
    return seed;
  }
}
