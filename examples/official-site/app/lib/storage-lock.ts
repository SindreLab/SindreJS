import { create_keyed_queue } from "sindrejs/general";

const queue = create_keyed_queue<string>();
const STORAGE_KEY = "official-site-storage";

export function with_storage_lock<T>(operation: () => T | Promise<T>) {
  return queue.run(STORAGE_KEY, operation);
}
