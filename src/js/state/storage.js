/**
 * Centralized storage keys used across Local Storage and Session Storage.
 */
export const STORAGE_KEYS = {
  USERS: 'shopnow_users',
  SESSION: 'shopnow_session',
  CART_PREFIX: 'shopnow_cart_',
  SAVED_PREFIX: 'shopnow_saved_',
  ORDERS: 'shopnow_orders',
  LAST_ORDER_ID: 'shopnow_last_order_id',
  PRODUCTS_CACHE: 'shopnow_products_cache_v3',
  CATEGORIES_CACHE: 'shopnow_categories_cache_v3',
};

const memoryFallback = {
  local: new Map(),
  session: new Map(),
};

/**
 * Resolve the requested Web Storage API safely with an in-memory fallback.
 * @param {'local' | 'session'} type
 * @returns {Storage | null}
 */
function getWebStorage(type) {
  if (typeof window === 'undefined') return null;
  try {
    const store = type === 'session' ? window.sessionStorage : window.localStorage;
    const probeKey = '__shopnow_probe__';
    store.setItem(probeKey, '1');
    store.removeItem(probeKey);
    return store;
  } catch {
    return null;
  }
}

/**
 * Read and parse a JSON value from localStorage or sessionStorage.
 * @template T
 * @param {'local' | 'session'} type
 * @param {string} key
 * @param {T} [fallback=null]
 * @returns {T}
 */
export function readJSON(type, key, fallback = null) {
  const store = getWebStorage(type);
  if (!store) {
    return memoryFallback[type].has(key) ? memoryFallback[type].get(key) : fallback;
  }
  try {
    const raw = store.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Serialize and store a JSON value in localStorage or sessionStorage.
 * @param {'local' | 'session'} type
 * @param {string} key
 * @param {unknown} value
 * @returns {boolean}
 */
export function writeJSON(type, key, value) {
  const store = getWebStorage(type);
  if (!store) {
    memoryFallback[type].set(key, structuredClone(value));
    return true;
  }
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove a key from localStorage or sessionStorage.
 * @param {'local' | 'session'} type
 * @param {string} key
 */
export function removeStorageItem(type, key) {
  const store = getWebStorage(type);
  if (!store) {
    memoryFallback[type].delete(key);
    return;
  }
  try {
    store.removeItem(key);
  } catch {
    // Ignore storage removal errors in restricted environments.
  }
}
