/**
 * In-memory data cache.
 *
 * The public pages and the admin panel read content synchronously (for example
 * `getHero()` returns an object, not a Promise). Supabase is asynchronous, so
 * this module keeps the latest Supabase snapshot in memory. The Supabase sync
 * layer hydrates this cache on start-up and after every realtime change.
 *
 * Nothing here is persisted to the browser: the database of record is Supabase.
 */

const cache = new Map();

export const getCached = (key, fallback) => {
  if (!cache.has(key)) return fallback;
  const value = cache.get(key);
  // A stored "null"/empty value must never reach components that expect an
  // object or an array.
  if (value === null || value === undefined || value === '') return fallback;
  return value;
};

export const hasCached = (key) => cache.has(key);

export const setCached = (key, value) => {
  cache.set(key, value);
};

export const removeCached = (key) => {
  cache.delete(key);
};

export const clearCache = () => cache.clear();

export const cachedKeys = () => Array.from(cache.keys());

/**
 * Tell the UI that some cached data changed. The existing components already
 * listen for `contentUpdated` (and some also listen for `storage`), so we keep
 * firing those events even though nothing touches localStorage anymore.
 */
export const notifyUpdate = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('contentUpdated'));
  window.dispatchEvent(new Event('supabaseUpdated'));
};
