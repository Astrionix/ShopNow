const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/**
 * Escape HTML special characters before interpolating untrusted or API text.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Format a numeric value as USD currency.
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  return currencyFormatter.format(Number(amount) || 0);
}

/**
 * Format an ISO timestamp into a readable local date and time string.
 * @param {string} isoString
 * @returns {string}
 */
export function formatDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return dateFormatter.format(date);
}

/**
 * Format a category slug or FakeStore category name into a clean display label.
 * @param {string} category
 * @returns {string}
 */
export function formatCategoryLabel(category) {
  const normalized = String(category || '')
    .replaceAll('-', ' ')
    .replace(/\bmens\b/gi, "men's")
    .replace(/\bwomens\b/gi, "women's");

  return normalized
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Compute struck-through original MRP when a product carries a meaningful discount.
 * @param {number} price
 * @param {number} discountPercentage
 * @returns {{ originalPrice: number, discountRounded: number } | null}
 */
export function getPriceDiscountInfo(price, discountPercentage = 0) {
  const pct = Math.round(Number(discountPercentage) || 0);
  const current = Number(price) || 0;
  if (pct < 5 || pct >= 90 || current <= 0) return null;
  const originalPrice = Math.round((current / (1 - pct / 100)) * 100) / 100;
  return { originalPrice, discountRounded: pct };
}

/**
 * Render a Flipkart-style green rating pill with review count.
 * @param {number} rate
 * @param {number} count
 * @returns {string}
 */
export function renderStarRating(rate = 0, count = 0) {
  const clamped = Math.max(0, Math.min(5, Number(rate) || 0));
  const pillBg =
    clamped >= 4
      ? 'bg-[#388e3c]'
      : clamped >= 3
        ? 'bg-[#ff9f00]'
        : 'bg-[#ff6161]';

  return `
    <div class="inline-flex items-center gap-2">
      <span class="tabular-nums inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-bold text-white ${pillBg}" aria-label="Rated ${clamped.toFixed(1)} out of 5">
        <span>${clamped.toFixed(1)}</span>
        <svg class="w-2.5 h-2.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
        </svg>
      </span>
      <span class="tabular-nums text-xs font-medium text-[#878787]">(${Number(count) || 0})</span>
    </div>
  `;
}
