interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class MemoryCacheStore {
  private store = new Map<string, CacheEntry<unknown>>();

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  deleteByPrefix(prefix: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear(): void {
    this.store.clear();
  }
}

// Gunakan globalThis agar instance Map bertahan saat Hot Module Replacement (HMR) di mode dev
const globalForCache = globalThis as unknown as {
  __gatelandServerCache?: MemoryCacheStore;
};

export const serverCache =
  globalForCache.__gatelandServerCache ?? new MemoryCacheStore();

if (process.env.NODE_ENV !== "production") {
  globalForCache.__gatelandServerCache = serverCache;
}