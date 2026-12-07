import { STORAGE_KEYS, readJSON, writeJSON, removeStorageItem } from './storage.js';

/**
 * Hash a password string using Web Crypto SHA-256 with a pure-JS fallback.
 * @param {string} value
 * @returns {Promise<string>}
 */
async function hashPassword(value) {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(`shopnow_salt_v1:${value}`);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  // Deterministic non-crypto fallback for environments without SubtleCrypto.
  let hash = 2166136261;
  const salted = `shopnow_salt_v1:${value}`;
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a_${(hash >>> 0).toString(16)}`;
}

function dispatchAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('shopnow:auth-change', { detail: { user: getCurrentUser() } }));
  }
}

/**
 * Retrieve all registered users from localStorage.
 * @returns {Array<object>}
 */
export function getRegisteredUsers() {
  const users = readJSON('local', STORAGE_KEYS.USERS, []);
  return Array.isArray(users) ? users : [];
}

/**
 * Get the currently logged-in user session from sessionStorage.
 * @returns {{ userId: string, fullName: string, email: string, loggedInAt: string } | null}
 */
export function getCurrentUser() {
  const session = readJSON('session', STORAGE_KEYS.SESSION, null);
  if (!session || !session.userId || !session.email) {
    return null;
  }
  return session;
}

/**
 * Check whether a user session is active.
 * @returns {boolean}
 */
export function isAuthenticated() {
  return getCurrentUser() !== null;
}

/**
 * Register a new user account in localStorage and establish a session.
 * @param {{ fullName: string, email: string, password: string }} payload
 * @returns {Promise<{ ok: boolean, user?: object, error?: string }>}
 */
export async function registerUser({ fullName, email, password }) {
  const cleanName = String(fullName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (cleanName.length < 2) {
    return { ok: false, error: 'Full name must be at least 2 characters.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (rawPassword.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const users = getRegisteredUsers();
  const duplicate = users.some((u) => u.email.toLowerCase() === cleanEmail);
  if (duplicate) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  const passwordHash = await hashPassword(rawPassword);
  const newUser = {
    id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    fullName: cleanName,
    email: cleanEmail,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeJSON('local', STORAGE_KEYS.USERS, [...users, newUser]);

  const session = {
    userId: newUser.id,
    fullName: newUser.fullName,
    email: newUser.email,
    loggedInAt: new Date().toISOString(),
  };
  writeJSON('session', STORAGE_KEYS.SESSION, session);
  dispatchAuthChange();

  return { ok: true, user: session };
}

/**
 * Authenticate an existing user and store active session in sessionStorage.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ ok: boolean, user?: object, error?: string }>}
 */
export async function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!cleanEmail || !rawPassword) {
    return { ok: false, error: 'Email and password are required.' };
  }

  const users = getRegisteredUsers();
  const user = users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!user) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const passwordHash = await hashPassword(rawPassword);
  if (user.passwordHash !== passwordHash) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const session = {
    userId: user.id,
    fullName: user.fullName,
    email: user.email,
    loggedInAt: new Date().toISOString(),
  };
  writeJSON('session', STORAGE_KEYS.SESSION, session);
  dispatchAuthChange();

  return { ok: true, user: session };
}

/**
 * Clear the active session from sessionStorage.
 */
export function logoutUser() {
  removeStorageItem('session', STORAGE_KEYS.SESSION);
  dispatchAuthChange();
}

/**
 * Restrict redirect targets to safe relative paths inside this application.
 * @param {string | null} target
 * @param {string} [fallback='/index.html']
 * @returns {string}
 */
export function sanitizeRedirect(target, fallback = '/index.html') {
  if (!target || typeof target !== 'string') return fallback;
  const trimmed = target.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback;
  }
  return trimmed;
}
