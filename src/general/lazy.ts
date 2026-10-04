/** Cache a module or resource after first use; retry after a failed import. */
export function lazy_module<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => pending ??= load().catch((reason: unknown) => {
    pending = undefined;
    throw reason;
  });
}
