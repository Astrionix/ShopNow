import {
  escapeHtml,
  formatCategoryLabel,
  formatCurrency,
  getPriceDiscountInfo,
  renderStarRating,
} from './format.js';

/**
 * Briefly display visual confirmation feedback on an Add to Cart button.
 * @param {HTMLButtonElement} button
 */
export function flashAddedFeedback(button) {
  if (!button || button.dataset.flashing === '1') return;
  button.dataset.flashing = '1';
  const originalHtml = button.innerHTML;
  button.innerHTML = `
    <span class="inline-flex items-center justify-center gap-1">
      <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/>
      </svg>
      Added
    </span>
  `;
  button.classList.remove('bg-[#ff9f00]', 'hover:bg-[#f39700]');
  button.classList.add('bg-[#388e3c]', 'hover:bg-[#2e7d32]');

  window.setTimeout(() => {
    button.innerHTML = originalHtml;
    button.classList.remove('bg-[#388e3c]', 'hover:bg-[#2e7d32]');
    button.classList.add('bg-[#ff9f00]', 'hover:bg-[#f39700]');
    delete button.dataset.flashing;
  }, 1100);
}

/**
 * Render a modern Flipkart-style product card.
 * @param {object} product
 * @returns {string}
 */
export function renderProductCard(product) {
  const id = Number(product.id);
  const title = escapeHtml(product.title);
  const category = escapeHtml(formatCategoryLabel(product.category));
  const brand = product.brand ? escapeHtml(product.brand) : '';
  const image = escapeHtml(product.image);
  const price = formatCurrency(product.price);
  const discountInfo = getPriceDiscountInfo(product.price, product.discountPercentage);
  const ratingHtml = renderStarRating(product.rating?.rate, product.rating?.count);
  const freeDelivery = Number(product.price) >= 100;

  return `
    <article class="group bg-white rounded-2xl border border-[#e4e7ed] hover:border-slate-300 hover:shadow-[0_6px_18px_rgba(0,0,0,0.08)] transition-all duration-200 flex flex-col overflow-hidden">
      <a href="/product.html?id=${encodeURIComponent(id)}" class="relative bg-white p-5 flex items-center justify-center h-52 overflow-hidden">
        <img
          src="${image}"
          alt="${title}"
          loading="lazy"
          class="max-h-44 w-auto object-contain group-hover:scale-105 transition-transform duration-300"
        />
      </a>

      <div class="px-4 pb-4 pt-1 flex flex-col flex-1 gap-2">
        <div class="flex items-center justify-between gap-2 text-[11px] font-medium text-[#878787]">
          <span class="truncate">${brand || category}</span>
          ${brand ? `<span class="truncate text-[#878787]/80">${category}</span>` : ''}
        </div>

        <a href="/product.html?id=${encodeURIComponent(id)}" class="text-sm font-medium text-[#212121] group-hover:text-[#2874f0] transition-colors line-clamp-2 min-h-[2.5rem] leading-snug">
          ${title}
        </a>

        <div class="flex items-center justify-between gap-2">
          ${ratingHtml}
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#f0f5ff] text-[#2874f0] text-[10px] font-bold tracking-tight">
            <svg class="w-2.5 h-2.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" d="M10 1l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V4l7-3zm3.2 6.8a.75.75 0 00-1.06-1.06L9 9.88 7.86 8.74a.75.75 0 00-1.06 1.06l1.67 1.67a.75.75 0 001.06 0l3.67-3.67z" clip-rule="evenodd"/>
            </svg>
            Assured
          </span>
        </div>

        <div class="mt-auto pt-2 space-y-2.5">
          <div class="space-y-0.5">
            <div class="flex flex-wrap items-baseline gap-2">
              <span class="tabular-nums text-base font-bold text-[#212121]">${price}</span>
              ${
                discountInfo
                  ? `<span class="tabular-nums text-xs text-[#878787] line-through">${formatCurrency(discountInfo.originalPrice)}</span>
                     <span class="tabular-nums text-xs font-bold text-[#388e3c]">${discountInfo.discountRounded}% off</span>`
                  : ''
              }
            </div>
            <p class="text-[11px] font-medium ${freeDelivery ? 'text-[#388e3c]' : 'text-[#878787]'}">
              ${freeDelivery ? 'Free delivery' : 'Free delivery on $100+'}
            </p>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <a href="/product.html?id=${encodeURIComponent(id)}" class="text-center py-2 rounded-lg text-xs font-semibold text-[#2874f0] bg-[#f0f5ff] hover:bg-blue-100 transition-colors">
              View
            </a>
            <button
              type="button"
              data-add-to-cart="${id}"
              class="py-2 rounded-lg text-xs font-bold text-white bg-[#ff9f00] hover:bg-[#f39700] active:scale-[0.98] transition-all cursor-pointer uppercase tracking-wide"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

/**
 * Render animated loading skeleton cards while fetching products.
 * @param {number} [count=8]
 * @returns {string}
 */
export function renderProductSkeletons(count = 8) {
  return Array.from({ length: count }, () => `
    <div class="bg-white rounded-2xl border border-[#e4e7ed] overflow-hidden animate-pulse">
      <div class="h-52 bg-slate-100"></div>
      <div class="p-4 space-y-3">
        <div class="h-3 bg-slate-100 rounded w-1/3"></div>
        <div class="h-4 bg-slate-200 rounded w-5/6"></div>
        <div class="h-4 bg-slate-200 rounded w-2/3"></div>
        <div class="h-6 bg-slate-200 rounded w-24"></div>
        <div class="grid grid-cols-2 gap-2 pt-2">
          <div class="h-8 bg-[#f0f5ff] rounded-lg"></div>
          <div class="h-8 bg-amber-100 rounded-lg"></div>
        </div>
      </div>
    </div>
  `).join('');
}
