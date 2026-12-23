/**
 * Dual-layer (In-Memory Map + localStorage) Page State Cache Buffer
 * Preserves active learning sessions, unsaved answers, timers, filters, and drafts
 * across route navigation and browser refreshes — scoped per authenticated user.
 */

const CACHE_PREFIX = 'pm_page_cache_v1';
const DEFAULT_MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CacheEnvelope<T> {
  updatedAt: number;
  data: T;
}

const memoryCache = new Map<string, CacheEnvelope<unknown>>();

function makeKey(pageKey: string, userId?: number | string | null): string {
  const scope = userId != null ? String(userId) : 'anon';
  return `${CACHE_PREFIX}:${scope}:${pageKey}`;
}

export function savePageCache<T>(pageKey: string, userId: number | string | null | undefined, data: T): void {
  const key = makeKey(pageKey, userId);
  const envelope: CacheEnvelope<T> = {
    updatedAt: Date.now(),
    data,
  };
  memoryCache.set(key, envelope);
  try {
    localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota or restricted mode errors; memory cache still holds it
  }
}

export function loadPageCache<T>(
  pageKey: string,
  userId: number | string | null | undefined,
  maxAgeMs = DEFAULT_MAX_AGE_MS
): T | null {
  const key = makeKey(pageKey, userId);
  const now = Date.now();

  const mem = memoryCache.get(key) as CacheEnvelope<T> | undefined;
  if (mem) {
    if (now - mem.updatedAt <= maxAgeMs) {
      return mem.data;
    }
    memoryCache.delete(key);
  }

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.updatedAt !== 'number') return null;
    if (now - parsed.updatedAt > maxAgeMs) {
      localStorage.removeItem(key);
      return null;
    }
    memoryCache.set(key, parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

export function clearPageCache(pageKey: string, userId?: number | string | null): void {
  const key = makeKey(pageKey, userId);
  memoryCache.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function clearAllUserPageCaches(userId?: number | string | null): void {
  const prefix = `${CACHE_PREFIX}:${userId != null ? String(userId) : ''}`;
  for (const key of Array.from(memoryCache.keys())) {
    if (!userId || key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(userId ? prefix : CACHE_PREFIX)) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
