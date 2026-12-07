import { STORAGE_KEYS, readJSON, writeJSON, removeStorageItem } from './storage.js';
import { getCurrentUser } from './auth.js';

export const FREE_SHIPPING_THRESHOLD = 100;
export const STANDARD_SHIPPING_FEE = 7.99;
export const TAX_RATE = 0.08;
export const MAX_ITEM_QUANTITY = 99;

function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function getStorageKey(prefix, userId = null) {
  const resolvedId = userId ?? getCurrentUser()?.userId ?? 'guest';
  return `${prefix}${resolvedId}`;
}

function getCartStorageKey(userId = null) {
  return getStorageKey(STORAGE_KEYS.CART_PREFIX, userId);
}

function getSavedStorageKey(userId = null) {
  return getStorageKey(STORAGE_KEYS.SAVED_PREFIX, userId);
}

function clampQuantity(qty) {
  const parsed = Number.parseInt(qty, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_ITEM_QUANTITY);
}

function dispatchCartChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('shopnow:cart-change', { detail: { count: getCartCount() } }));
  }
}

/**
 * Read current cart items from localStorage for the active user (or guest).
 * @param {string | null} [userId=null]
 * @returns {Array<{ id: number, title: string, price: number, image: string, category: string, quantity: number }>}
 */
export function getCartItems(userId = null) {
  const items = readJSON('local', getCartStorageKey(userId), []);
  return Array.isArray(items) ? items : [];
}

function saveCartItems(items, userId = null) {
  writeJSON('local', getCartStorageKey(userId), items);
  dispatchCartChange();
}

/**
 * Add a product to the cart or increment its quantity.
 * @param {object} product
 * @param {number} [quantity=1]
 * @returns {Array<object>}
 */
export function addToCart(product, quantity = 1) {
  if (!product || !product.id) return getCartItems();

  const qtyToAdd = clampQuantity(quantity);
  const items = getCartItems();
  const existingIndex = items.findIndex((item) => item.id === product.id);

  if (existingIndex >= 0) {
    const updated = [...items];
    updated[existingIndex] = {
      ...updated[existingIndex],
      quantity: clampQuantity(updated[existingIndex].quantity + qtyToAdd),
    };
    saveCartItems(updated);
    return updated;
  }

  const nextItems = [
    ...items,
    {
      id: product.id,
      title: String(product.title || 'Untitled Product'),
      price: roundCurrency(product.price || 0),
      image: String(product.image || ''),
      category: String(product.category || ''),
      quantity: qtyToAdd,
    },
  ];
  saveCartItems(nextItems);
  return nextItems;
}

/**
 * Update the quantity of a product in the cart. Quantities <= 0 remove the item.
 * @param {number} productId
 * @param {number} quantity
 * @returns {Array<object>}
 */
export function updateCartQuantity(productId, quantity) {
  const id = Number(productId);
  const parsed = Number.parseInt(quantity, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return removeFromCart(id);
  }

  const clamped = Math.min(parsed, MAX_ITEM_QUANTITY);
  const nextItems = getCartItems().map((item) =>
    item.id === id ? { ...item, quantity: clamped } : item,
  );
  saveCartItems(nextItems);
  return nextItems;
}

/**
 * Remove a specific product from the cart.
 * @param {number} productId
 * @returns {Array<object>}
 */
export function removeFromCart(productId) {
  const id = Number(productId);
  const nextItems = getCartItems().filter((item) => item.id !== id);
  saveCartItems(nextItems);
  return nextItems;
}

/**
 * Clear all items from the active cart.
 */
export function clearCart() {
  saveCartItems([]);
}

function mergeItemArrays(baseItems, incomingItems) {
  const merged = [...baseItems];
  for (const incoming of incomingItems) {
    const existingIndex = merged.findIndex((item) => item.id === incoming.id);
    if (existingIndex >= 0) {
      merged[existingIndex] = {
        ...merged[existingIndex],
        quantity: clampQuantity(merged[existingIndex].quantity + incoming.quantity),
      };
    } else {
      merged.push(incoming);
    }
  }
  return merged;
}

/**
 * Merge any guest cart and saved items into a newly authenticated user's lists.
 * @param {string} userId
 */
export function mergeGuestCartToUser(userId) {
  if (!userId) return;

  const guestItems = getCartItems('guest');
  if (guestItems.length > 0) {
    const mergedCart = mergeItemArrays(getCartItems(userId), guestItems);
    saveCartItems(mergedCart, userId);
    removeStorageItem('local', getCartStorageKey('guest'));
  }

  const guestSaved = getSavedItems('guest');
  if (guestSaved.length > 0) {
    const mergedSaved = mergeItemArrays(getSavedItems(userId), guestSaved);
    writeJSON('local', getSavedStorageKey(userId), mergedSaved);
    removeStorageItem('local', getSavedStorageKey('guest'));
  }
}

/**
 * Read Saved for Later items from localStorage for the active user (or guest).
 * @param {string | null} [userId=null]
 * @returns {Array<object>}
 */
export function getSavedItems(userId = null) {
  const items = readJSON('local', getSavedStorageKey(userId), []);
  return Array.isArray(items) ? items : [];
}

/**
 * Move an item from the active cart into Saved for Later.
 * @param {number} productId
 * @returns {{ cart: Array<object>, saved: Array<object> }}
 */
export function saveItemForLater(productId) {
  const id = Number(productId);
  const cartItems = getCartItems();
  const target = cartItems.find((item) => item.id === id);
  if (!target) {
    return { cart: cartItems, saved: getSavedItems() };
  }

  const nextCart = cartItems.filter((item) => item.id !== id);
  const nextSaved = mergeItemArrays(getSavedItems(), [{ ...target, quantity: target.quantity || 1 }]);
  writeJSON('local', getSavedStorageKey(), nextSaved);
  saveCartItems(nextCart);
  return { cart: nextCart, saved: nextSaved };
}

/**
 * Move an item from Saved for Later back into the active cart.
 * @param {number} productId
 * @returns {{ cart: Array<object>, saved: Array<object> }}
 */
export function moveSavedToCart(productId) {
  const id = Number(productId);
  const savedItems = getSavedItems();
  const target = savedItems.find((item) => item.id === id);
  if (!target) {
    return { cart: getCartItems(), saved: savedItems };
  }

  const nextSaved = savedItems.filter((item) => item.id !== id);
  writeJSON('local', getSavedStorageKey(), nextSaved);
  const nextCart = addToCart(target, target.quantity || 1);
  return { cart: nextCart, saved: nextSaved };
}

/**
 * Remove an item from the Saved for Later list.
 * @param {number} productId
 * @returns {Array<object>}
 */
export function removeSavedItem(productId) {
  const id = Number(productId);
  const nextSaved = getSavedItems().filter((item) => item.id !== id);
  writeJSON('local', getSavedStorageKey(), nextSaved);
  return nextSaved;
}

/**
 * Get the total quantity of items currently in the cart.
 * @returns {number}
 */
export function getCartCount() {
  return getCartItems().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

/**
 * Compute subtotal, shipping, tax, and total for a cart item array.
 * @param {Array<object>} [items=getCartItems()]
 */
export function calculateCartTotals(items = getCartItems()) {
  const itemCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0),
  );
  const qualifiesForFreeShipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD;
  const shipping = qualifiesForFreeShipping ? 0 : STANDARD_SHIPPING_FEE;
  const tax = roundCurrency(subtotal * TAX_RATE);
  const total = roundCurrency(subtotal + shipping + tax);
  const freeShippingRemaining =
    subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD
      ? roundCurrency(FREE_SHIPPING_THRESHOLD - subtotal)
      : 0;

  return {
    itemCount,
    subtotal,
    shipping,
    tax,
    total,
    qualifiesForFreeShipping,
    freeShippingRemaining,
  };
}
