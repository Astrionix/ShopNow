import { FREE_SHIPPING_THRESHOLD } from './cart.js';

export const PARENT_DEPARTMENTS = [
  { key: 'all', label: 'All Collections', categories: [] },
  {
    key: 'tech',
    label: 'Electronics & Tech',
    categories: ['smartphones', 'laptops', 'tablets', 'electronics', 'mobile-accessories'],
  },
  {
    key: 'fashion',
    label: 'Fashion & Apparel',
    categories: ["men's clothing", "women's clothing", 'mens-shirts', 'womens-dresses', 'tops'],
  },
  {
    key: 'footwear-bags',
    label: 'Footwear & Bags',
    categories: ['mens-shoes', 'womens-shoes', 'womens-bags'],
  },
  {
    key: 'home-kitchen',
    label: 'Home & Kitchen',
    categories: ['furniture', 'home-decoration', 'kitchen-accessories', 'groceries'],
  },
  {
    key: 'beauty',
    label: 'Beauty & Care',
    categories: ['beauty', 'fragrances', 'skin-care'],
  },
  {
    key: 'watches-jewelry',
    label: 'Watches & Jewelry',
    categories: ['jewelery', 'womens-jewellery', 'mens-watches', 'womens-watches', 'sunglasses'],
  },
  {
    key: 'auto-sports',
    label: 'Auto & Sports',
    categories: ['sports-accessories', 'motorcycle', 'vehicle'],
  },
];

export const PRICE_RANGES = [
  { key: 'all', label: 'All Prices', min: null, max: null },
  { key: 'under-25', label: 'Under $25', min: 0, max: 25 },
  { key: '25-100', label: '$25 – $100', min: 25, max: 100 },
  { key: '100-500', label: '$100 – $500', min: 100, max: 500 },
  { key: 'over-500', label: 'Over $500', min: 500, max: null },
];

/**
 * Get the available sub-collections for a parent department given loaded categories.
 * @param {string} departmentKey
 * @param {Array<string>} availableCategories
 * @returns {Array<string>}
 */
export function getDepartmentCategories(departmentKey, availableCategories = []) {
  if (departmentKey === 'all') return availableCategories;
  const dept = PARENT_DEPARTMENTS.find((item) => item.key === departmentKey);
  if (!dept) return [];
  const availableSet = new Set(availableCategories);
  return dept.categories.filter((cat) => availableSet.has(cat));
}

/**
 * Find the parent department key for a given category slug.
 * @param {string} category
 * @returns {string}
 */
export function getDepartmentKeyForCategory(category) {
  const match = PARENT_DEPARTMENTS.find(
    (dept) => dept.key !== 'all' && dept.categories.includes(category),
  );
  return match ? match.key : 'all';
}

/**
 * Extract sorted brands with item counts from a product list.
 * @param {Array<object>} products
 * @returns {Array<{ brand: string, count: number }>}
 */
export function getAvailableBrands(products = []) {
  const counts = new Map();
  for (const item of products) {
    const brand = String(item.brand || '').trim();
    if (!brand) continue;
    counts.set(brand, (counts.get(brand) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([brand, count]) => ({ brand, count }))
    .sort((a, b) => b.count - a.count || a.brand.localeCompare(b.brand));
}

/**
 * Filter and sort products across search, multi-select collections, price range, rating, brands, and free delivery.
 * @param {Array<object>} products
 * @param {{
 *   searchQuery?: string,
 *   selectedCategories?: Array<string>,
 *   minPrice?: number | null,
 *   maxPrice?: number | null,
 *   minRating?: number,
 *   selectedBrands?: Array<string>,
 *   freeShippingOnly?: boolean,
 *   sortBy?: string
 * }} filters
 * @returns {Array<object>}
 */
export function filterAndSortProducts(products, filters = {}) {
  const {
    searchQuery = '',
    selectedCategories = [],
    minPrice = null,
    maxPrice = null,
    minRating = 0,
    selectedBrands = [],
    freeShippingOnly = false,
    sortBy = 'featured',
  } = filters;

  const query = String(searchQuery || '').trim().toLowerCase();
  const catSet = new Set(selectedCategories);
  const brandSet = new Set(selectedBrands);

  const filtered = products.filter((product) => {
    if (catSet.size > 0 && !catSet.has(product.category)) return false;
    if (brandSet.size > 0 && !brandSet.has(product.brand)) return false;

    const price = Number(product.price) || 0;
    if (minPrice !== null && minPrice !== '' && price < Number(minPrice)) return false;
    if (maxPrice !== null && maxPrice !== '' && price > Number(maxPrice)) return false;

    if (freeShippingOnly && price < FREE_SHIPPING_THRESHOLD) return false;

    const rate = Number(product.rating?.rate) || 0;
    if (minRating > 0 && rate < minRating) return false;

    if (!query) return true;
    if (product._searchText) {
      return product._searchText.includes(query);
    }
    return (
      String(product.title || '').toLowerCase().includes(query) ||
      String(product.description || '').toLowerCase().includes(query) ||
      String(product.category || '').toLowerCase().includes(query) ||
      String(product.brand || '').toLowerCase().includes(query)
    );
  });

  if (sortBy === 'price-asc') {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (sortBy === 'price-desc') {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  if (sortBy === 'rating-desc') {
    return [...filtered].sort((a, b) => (b.rating?.rate || 0) - (a.rating?.rate || 0));
  }
  return filtered;
}
