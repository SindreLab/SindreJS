export interface KeyedQueue<K> {
  run<T>(key: K, operation: () => T | Promise<T>): Promise<T>;
  pending(key: K): boolean;
}

/** Serializes related async work while allowing unrelated keys to run in parallel. */
export function create_keyed_queue<K = string>(): KeyedQueue<K> {
  const tails = new Map<K, Promise<void>>();
  const run = <T>(key: K, operation: () => T | Promise<T>): Promise<T> => {
    const previous = tails.get(key) ?? Promise.resolve();
    const result = previous.catch(() => undefined).then(() => operation());
    const tail = result.then(() => undefined, () => undefined);
    tails.set(key, tail);
    void tail.then(() => { if (tails.get(key) === tail) tails.delete(key); });
    return result;
  };
  return {
    run,
    pending: (key) => tails.has(key),
  };
}
