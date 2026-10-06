export type StorageArea = "local" | "session";

export type SafeStorage = {
  get(key: string): string | null;
  set(key: string, value: string): boolean;
  remove(key: string): boolean;
};

/** Browser storage access that stays safe during SSR, privacy mode, and quota errors. */
export function create_safe_storage(area: StorageArea = "local"): SafeStorage {
  const getStorage = (): Storage | undefined => {
    try {
      return typeof window === "undefined" ? undefined : window[`${area}Storage`];
    } catch {
      return undefined;
    }
  };
  return {
    get: (key) => { try { return getStorage()?.getItem(key) ?? null; } catch { return null; } },
    set: (key, value) => { try { const storage = getStorage(); if (!storage) return false; storage.setItem(key, value); return true; } catch { return false; } },
    remove: (key) => { try { const storage = getStorage(); if (!storage) return false; storage.removeItem(key); return true; } catch { return false; } },
  };
}
