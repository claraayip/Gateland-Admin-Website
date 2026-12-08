import { serverCache } from "./ServerCache";
import { clientCache } from "./ClientCache";

const DEFAULT_TTL_MS = 30_000; // 30 detik

function getActiveStore() {
  return typeof window === "undefined" ? serverCache : clientCache;
}

/**
 * Mengambil data dari cache jika belum kedaluwarsa, atau menjalankan fetcher
 * lalu menyimpan hasilnya ke cache.
 */
export async function getOrSetCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS
): Promise<T> {
  const store = getActiveStore();
  const cached = store.get<T>(key);

  if (cached !== null) {
    return cached;
  }

  const freshData = await fetcher();
  store.set<T>(key, freshData, ttlMs);
  return freshData;
}

/**
 * Menghapus semua entri cache yang diawali dengan prefix tertentu
 * (berguna saat terjadi mutasi POST/PATCH/DELETE).
 */
export function invalidateCacheByPrefix(prefix: string): void {
  const store = getActiveStore();
  store.deleteByPrefix(prefix);
}

export { serverCache, clientCache };