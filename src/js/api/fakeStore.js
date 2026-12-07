import { STORAGE_KEYS, readJSON, writeJSON } from '../state/storage.js';

const FAKESTORE_API_URL = 'https://fakestoreapi.com';
const DUMMYJSON_API_URL = 'https://dummyjson.com';
export const DUMMYJSON_ID_OFFSET = 10000;
export const EXPANDED_ID_OFFSET = 100000;
export const TARGET_CATALOG_SIZE = 20000;

const VARIANT_MODIFIERS = [
  'Pro Edition',
  'Classic Series',
  '2026 Edition',
  'Studio Grade',
  'Signature Line',
  'Compact Series',
  'Ultra Pack',
  'Essential Fit',
  'Deluxe Finish',
  'Prime Select',
  'Everyday Core',
  'Limited Release',
];

const VARIANT_COLORS = [
  'Midnight Black',
  'Arctic White',
  'Royal Blue',
  'Graphite Grey',
  'Sandstone',
  'Emerald Green',
  'Slate Silver',
  'Amber Gold',
  'Ocean Teal',
  'Ruby Red',
];

let memoryExpandedCatalog = null;
let memoryCatalogSourceSignature = '';

/**
 * Fetch and parse JSON safely, handling empty responses (such as unknown IDs).
 * @param {string} url
 * @returns {Promise<any>}
 */
async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  const text = await response.text();
  if (!text.trim()) {
    return null;
  }
  return JSON.parse(text);
}

/**
 * Normalize a DummyJSON product into ShopNow's unified product shape.
 * @param {object} item
 * @returns {object}
 */
export function normalizeDummyJsonProduct(item) {
  const reviewCount =
    Array.isArray(item.reviews) && item.reviews.length > 0
      ? item.reviews.length * 25
      : Math.max(12, Number(item.stock) || 18);

  const thumbnail = String(item.thumbnail || item.images?.[0] || '');
  const images =
    Array.isArray(item.images) && item.images.length > 0
      ? item.images.map(String)
      : thumbnail
        ? [thumbnail]
        : [];

  return {
    id: DUMMYJSON_ID_OFFSET + Number(item.id),
    title: String(item.title || 'Untitled Product'),
    price: Number(item.price) || 0,
    discountPercentage: Number(item.discountPercentage) || 0,
    description: String(item.description || ''),
    category: String(item.category || 'general'),
    image: thumbnail,
    images,
    rating: {
      rate: Number(item.rating) || 4.2,
      count: reviewCount,
    },
    brand: item.brand ? String(item.brand) : '',
    stock: Number.isFinite(Number(item.stock)) ? Number(item.stock) : 25,
    warrantyInformation: item.warrantyInformation ? String(item.warrantyInformation) : '',
    returnPolicy: item.returnPolicy ? String(item.returnPolicy) : '30 days return policy',
    reviews: Array.isArray(item.reviews) ? item.reviews : [],
    source: 'dummyjson',
  };
}

function buildSearchIndexField(item) {
  return `${item.title} ${item.category} ${item.brand || ''} ${item.description}`.toLowerCase();
}

/**
 * Deterministically expand base API products in memory up to targetCount items
 * without exceeding Web Storage quota.
 * @param {Array<object>} baseProducts
 * @param {number} [targetCount=TARGET_CATALOG_SIZE]
 * @returns {Array<object>}
 */
export function expandCatalog(baseProducts, targetCount = TARGET_CATALOG_SIZE) {
  const indexedBase = baseProducts.map((item) => ({
    ...item,
    _searchText: buildSearchIndexField(item),
  }));

  if (!targetCount || targetCount <= indexedBase.length || indexedBase.length === 0) {
    return indexedBase;
  }

  const expanded = [...indexedBase];
  const extraNeeded = targetCount - indexedBase.length;

  for (let i = 0; i < extraNeeded; i += 1) {
    const base = indexedBase[i % indexedBase.length];
    const cycle = Math.floor(i / indexedBase.length);
    const modifier = VARIANT_MODIFIERS[(i + cycle) % VARIANT_MODIFIERS.length];
    const color = VARIANT_COLORS[(i * 3 + cycle) % VARIANT_COLORS.length];

    // Subtle deterministic price & rating variance per variant
    const priceFactor = 0.85 + ((i * 7 + cycle) % 41) / 100;
    const rawPrice = Math.max(4.99, Number(base.price || 19.99) * priceFactor);
    const price = Math.round(rawPrice * 100) / 100;

    const rateDelta = (((i + cycle) % 11) - 5) * 0.1;
    const rate = Math.max(3.2, Math.min(5.0, Math.round(((base.rating?.rate || 4.2) + rateDelta) * 10) / 10));
    const count = (base.rating?.count || 40) + ((i * 13) % 450);

    const variantTitle = `${base.title} — ${color} (${modifier} #${cycle + 1})`;
    const variantItem = {
      ...base,
      id: EXPANDED_ID_OFFSET + i + 1,
      title: variantTitle,
      price,
      discountPercentage: ((i * 5 + 8) % 35) + 5,
      rating: { rate, count },
      stock: ((i * 3) % 45) + 5,
      source: 'expanded',
    };
    variantItem._searchText = buildSearchIndexField(variantItem);
    expanded.push(variantItem);
  }

  return expanded;
}

/**
 * Fetch base products from FakeStore API and DummyJSON (cached cleanly in sessionStorage),
 * then expand deterministically in memory to targetCount.
 * @param {{ forceRefresh?: boolean, targetCount?: number }} [options]
 * @returns {Promise<Array<object>>}
 */
export async function getProducts({ forceRefresh = false, targetCount = TARGET_CATALOG_SIZE } = {}) {
  let baseProducts = null;

  if (!forceRefresh) {
    const cached = readJSON('session', STORAGE_KEYS.PRODUCTS_CACHE, null);
    if (Array.isArray(cached) && cached.length > 0) {
      baseProducts = cached;
    }
  }

  if (!baseProducts) {
    const [fakeStoreResult, dummyJsonResult] = await Promise.allSettled([
      fetchJson(`${FAKESTORE_API_URL}/products`),
      fetchJson(`${DUMMYJSON_API_URL}/products?limit=0`),
    ]);

    const fakeStoreItems =
      fakeStoreResult.status === 'fulfilled' && Array.isArray(fakeStoreResult.value)
        ? fakeStoreResult.value.map((item) => ({
            ...item,
            images: item.image ? [item.image] : [],
            returnPolicy: '30 days return policy',
            reviews: [],
            source: 'fakestore',
          }))
        : [];

    const dummyJsonRaw =
      dummyJsonResult.status === 'fulfilled' && Array.isArray(dummyJsonResult.value?.products)
        ? dummyJsonResult.value.products
        : [];
    const dummyJsonItems = dummyJsonRaw.map(normalizeDummyJsonProduct);

    baseProducts = [...fakeStoreItems, ...dummyJsonItems];
    if (baseProducts.length === 0) {
      throw new Error('Unable to load products from catalog APIs.');
    }

    writeJSON('session', STORAGE_KEYS.PRODUCTS_CACHE, baseProducts);
    const derivedCategories = Array.from(new Set(baseProducts.map((item) => item.category))).sort((a, b) =>
      a.localeCompare(b),
    );
    writeJSON('session', STORAGE_KEYS.CATEGORIES_CACHE, derivedCategories);
  }

  const signature = `${baseProducts.length}:${targetCount}`;
  if (!forceRefresh && memoryExpandedCatalog && memoryCatalogSourceSignature === signature) {
    return memoryExpandedCatalog;
  }

  const result = expandCatalog(baseProducts, targetCount);
  memoryExpandedCatalog = result;
  memoryCatalogSourceSignature = signature;
  return result;
}

/**
 * Fetch or derive all available product categories across collections.
 * @param {{ forceRefresh?: boolean }} [options]
 * @returns {Promise<Array<string>>}
 */
export async function getCategories({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = readJSON('session', STORAGE_KEYS.CATEGORIES_CACHE, null);
    if (Array.isArray(cached) && cached.length > 0) {
      return cached;
    }
  }

  const products = await getProducts({ forceRefresh, targetCount: 0 });
  return Array.from(new Set(products.map((item) => item.category))).sort((a, b) =>
    a.localeCompare(b),
  );
}

/**
 * Fetch a single product by ID across FakeStore, DummyJSON, and expanded catalog items.
 * @param {string | number} id
 * @returns {Promise<object | null>}
 */
export async function getProductById(id) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return null;
  }

  if (memoryExpandedCatalog) {
    const memHit = memoryExpandedCatalog.find((item) => item.id === numericId);
    if (memHit) return memHit;
  }

  if (numericId > EXPANDED_ID_OFFSET) {
    const fullCatalog = await getProducts();
    return fullCatalog.find((item) => item.id === numericId) || null;
  }

  const cached = readJSON('session', STORAGE_KEYS.PRODUCTS_CACHE, null);
  if (Array.isArray(cached)) {
    const hit = cached.find((item) => item.id === numericId);
    if (hit) return hit;
  }

  if (numericId > DUMMYJSON_ID_OFFSET) {
    const dummyProduct = await fetchJson(
      `${DUMMYJSON_API_URL}/products/${encodeURIComponent(numericId - DUMMYJSON_ID_OFFSET)}`,
    );
    return dummyProduct && typeof dummyProduct === 'object'
      ? normalizeDummyJsonProduct(dummyProduct)
      : null;
  }

  const product = await fetchJson(`${FAKESTORE_API_URL}/products/${encodeURIComponent(numericId)}`);
  return product && typeof product === 'object'
    ? {
        ...product,
        images: product.image ? [product.image] : [],
        returnPolicy: '30 days return policy',
        reviews: [],
        source: 'fakestore',
      }
    : null;
}
