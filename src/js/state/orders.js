import { STORAGE_KEYS, readJSON, writeJSON } from './storage.js';

/**
 * Generate a readable unique ShopNow order ID (e.g., SN-20261206-48129A).
 * @returns {string}
 */
export function generateOrderId() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `SN-${yyyy}${mm}${dd}-${suffix}`;
}

/**
 * Read all stored orders from localStorage.
 * @returns {Array<object>}
 */
export function getAllOrders() {
  const orders = readJSON('local', STORAGE_KEYS.ORDERS, []);
  return Array.isArray(orders) ? orders : [];
}

/**
 * Create and persist a new order to localStorage and record last order ID in sessionStorage.
 * @param {{
 *   user: { userId: string, fullName: string, email: string },
 *   items: Array<object>,
 *   pricing: { subtotal: number, shipping: number, tax: number, total: number, itemCount: number },
 *   shippingAddress: object,
 *   payment: { method: 'card' | 'cod', label: string, last4?: string }
 * }} payload
 * @returns {object}
 */
export function createOrder({ user, items, pricing, shippingAddress, payment }) {
  const order = {
    orderId: generateOrderId(),
    userId: user.userId,
    customerName: shippingAddress.fullName || user.fullName,
    customerEmail: shippingAddress.email || user.email,
    createdAt: new Date().toISOString(),
    status: 'Confirmed',
    items: items.map((item) => ({ ...item })),
    pricing: { ...pricing },
    shippingAddress: { ...shippingAddress },
    payment: { ...payment },
  };

  const existing = getAllOrders();
  writeJSON('local', STORAGE_KEYS.ORDERS, [order, ...existing]);
  writeJSON('session', STORAGE_KEYS.LAST_ORDER_ID, order.orderId);

  return order;
}

/**
 * Retrieve orders belonging to a specific user, sorted newest first.
 * @param {string} userId
 * @returns {Array<object>}
 */
export function getOrdersByUser(userId) {
  if (!userId) return [];
  return getAllOrders()
    .filter((order) => order.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Look up a specific order by its order ID.
 * @param {string} orderId
 * @returns {object | null}
 */
export function getOrderById(orderId) {
  if (!orderId) return null;
  return getAllOrders().find((order) => order.orderId === orderId) || null;
}

/**
 * Read the most recently placed order ID from sessionStorage.
 * @returns {string | null}
 */
export function getLastOrderId() {
  return readJSON('session', STORAGE_KEYS.LAST_ORDER_ID, null);
}
