import { getProductById, getProducts } from '../api/fakeStore.js';
import { addToCart, MAX_ITEM_QUANTITY } from '../state/cart.js';
import { initLayout } from '../ui/navbar.js';
import {
  escapeHtml,
  formatCategoryLabel,
  formatCurrency,
  formatDateTime,
  getPriceDiscountInfo,
  renderStarRating,
} from '../ui/format.js';
import { flashAddedFeedback, renderProductCard } from '../ui/productCard.js';
import { showToast } from '../ui/toast.js';

initLayout({ activePage: 'home' });

const container = document.getElementById('product-detail-container');
const relatedSection = document.getElementById('related-products-section');
const relatedGrid = document.getElementById('related-products-grid');

let currentProduct = null;
let relatedProducts = [];

function getEstimatedDeliveryDate() {
  const delivery = new Date();
  delivery.setDate(delivery.getDate() + 3);
  return delivery.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function renderNotFound(message = 'We could not find the requested product.') {
  if (!container) return;
  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-[#e4e7ed] p-10 text-center max-w-lg mx-auto shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
      <h1 class="text-xl font-bold text-[#212121]">Product Not Found</h1>
      <p class="text-sm text-[#878787] mt-2">${escapeHtml(message)}</p>
      <a href="/index.html" class="inline-flex items-center justify-center mt-6 px-7 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors">
        Back to ShopNow
      </a>
    </div>
  `;
}

function renderReviewsSection(product) {
  const reviews = Array.isArray(product.reviews) ? product.reviews : [];
  if (reviews.length === 0) {
    return `
      <div class="pt-6 border-t border-[#e4e7ed] space-y-2">
        <h2 class="text-base font-bold text-[#212121]">Ratings &amp; Reviews</h2>
        <div class="flex flex-wrap items-center gap-4 bg-[#f0f5ff]/50 rounded-xl p-4 border border-slate-100">
          ${renderStarRating(product.rating?.rate, product.rating?.count)}
          <span class="text-xs text-[#878787]">Verified ratings collected across ${Number(product.rating?.count) || 0} buyers.</span>
        </div>
      </div>
    `;
  }

  return `
    <div class="pt-6 border-t border-[#e4e7ed] space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-base font-bold text-[#212121]">Ratings &amp; Reviews</h2>
        ${renderStarRating(product.rating?.rate, product.rating?.count)}
      </div>

      <div class="space-y-3">
        ${reviews
          .slice(0, 4)
          .map(
            (rev) => `
          <div class="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="tabular-nums inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-bold text-white ${
                Number(rev.rating) >= 4 ? 'bg-[#388e3c]' : Number(rev.rating) >= 3 ? 'bg-[#ff9f00]' : 'bg-[#ff6161]'
              }">
                ${Number(rev.rating || 5).toFixed(1)} ★
              </span>
              <span class="text-[11px] text-[#878787]">${rev.date ? escapeHtml(formatDateTime(rev.date)) : 'Verified Buyer'}</span>
            </div>
            <p class="text-sm text-[#212121]">${escapeHtml(rev.comment || 'Great quality product!')}</p>
            <p class="text-xs font-medium text-[#878787]">${escapeHtml(rev.reviewerName || 'Verified Customer')} &middot; Certified Buyer</p>
          </div>
        `,
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderProductDetail(product) {
  if (!container) return;
  document.title = `${product.title} — ShopNow`;

  const title = escapeHtml(product.title);
  const category = escapeHtml(formatCategoryLabel(product.category));
  const brand = product.brand ? escapeHtml(product.brand) : '';
  const description = escapeHtml(product.description);
  const galleryImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image].filter(Boolean);
  const mainImage = escapeHtml(galleryImages[0] || '');
  const discountInfo = getPriceDiscountInfo(product.price, product.discountPercentage);
  const freeDelivery = Number(product.price) >= 100;

  container.innerHTML = `
    <div class="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-[#e4e7ed] p-4 sm:p-6">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div class="flex flex-col-reverse sm:flex-row gap-3">
            ${
              galleryImages.length > 1
                ? `
              <div class="flex sm:flex-col gap-2 overflow-x-auto no-scrollbar sm:w-16 flex-shrink-0" id="pdp-thumbnails">
                ${galleryImages
                  .slice(0, 5)
                  .map(
                    (imgUrl, idx) => `
                  <button
                    type="button"
                    data-thumb-url="${escapeHtml(imgUrl)}"
                    class="w-16 h-16 rounded-lg border p-1 bg-white flex items-center justify-center flex-shrink-0 cursor-pointer transition-colors ${
                      idx === 0 ? 'border-[#2874f0] ring-1 ring-[#2874f0]' : 'border-slate-200 hover:border-[#2874f0]'
                    }"
                  >
                    <img src="${escapeHtml(imgUrl)}" alt="${title} thumbnail ${idx + 1}" class="max-h-full w-auto object-contain" />
                  </button>
                `,
                  )
                  .join('')}
              </div>
            `
                : ''
            }

            <div class="flex-1 border border-[#e4e7ed] rounded-xl bg-white p-6 sm:p-8 flex items-center justify-center min-h-[320px] sm:min-h-[390px]">
              <img
                id="pdp-main-image"
                src="${mainImage}"
                alt="${title}"
                class="max-h-80 w-auto object-contain transition-transform duration-300 hover:scale-105"
              />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              id="add-to-cart-btn"
              class="flex items-center justify-center gap-2 py-3.5 px-4 rounded-lg text-sm font-bold text-white bg-[#ff9f00] hover:bg-[#f39700] shadow-xs transition-colors cursor-pointer uppercase tracking-wide"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0020 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/>
              </svg>
              Add to Cart
            </button>
            <button
              type="button"
              id="buy-now-btn"
              class="flex items-center justify-center gap-2 py-3.5 px-4 rounded-lg text-sm font-bold text-white bg-[#fb641b] hover:bg-[#e85a16] shadow-xs transition-colors cursor-pointer uppercase tracking-wide"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>
              </svg>
              Buy Now
            </button>
          </div>
        </div>

        <div class="lg:col-span-7 space-y-5">
          <nav class="text-xs text-[#878787] flex flex-wrap items-center gap-1.5" aria-label="Breadcrumb">
            <a href="/index.html" class="hover:text-[#2874f0]">Home</a>
            <span>&rsaquo;</span>
            <a href="/index.html?category=${encodeURIComponent(product.category)}" class="hover:text-[#2874f0]">${category}</a>
            <span>&rsaquo;</span>
            <span class="text-[#212121] truncate max-w-xs sm:max-w-md">${title}</span>
          </nav>

          <div class="space-y-2">
            ${brand ? `<p class="text-xs font-bold uppercase tracking-wider text-[#878787]">${brand}</p>` : ''}
            <h1 class="text-xl sm:text-2xl font-medium text-[#212121] leading-snug">${title}</h1>
            <div class="flex flex-wrap items-center gap-3">
              ${renderStarRating(product.rating?.rate, product.rating?.count)}
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#f0f5ff] text-[#2874f0] text-xs font-bold">
                <svg class="w-3 h-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fill-rule="evenodd" d="M10 1l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V4l7-3zm3.2 6.8a.75.75 0 00-1.06-1.06L9 9.88 7.86 8.74a.75.75 0 00-1.06 1.06l1.67 1.67a.75.75 0 001.06 0l3.67-3.67z" clip-rule="evenodd"/>
                </svg>
                ShopNow Assured
              </span>
            </div>
          </div>

          <div class="space-y-1">
            <p class="text-xs font-bold text-[#388e3c]">Special price</p>
            <div class="flex flex-wrap items-baseline gap-3">
              <span class="tabular-nums text-3xl font-bold text-[#212121]">${formatCurrency(product.price)}</span>
              ${
                discountInfo
                  ? `<span class="tabular-nums text-base text-[#878787] line-through">${formatCurrency(discountInfo.originalPrice)}</span>
                     <span class="tabular-nums text-sm font-bold text-[#388e3c]">${discountInfo.discountRounded}% off</span>`
                  : ''
              }
            </div>
          </div>

          <div class="space-y-2.5 pt-1">
            <h2 class="text-sm font-bold text-[#212121]">Available offers</h2>
            <ul class="space-y-2 text-xs sm:text-sm text-[#212121]">
              <li class="flex items-start gap-2">
                <span class="text-[#388e3c] mt-0.5 flex-shrink-0">
                  <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A.997.997 0 012 10V5a3 3 0 013-3h5c.256 0 .512.098.707.293l7 7zM5 6a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd"/></svg>
                </span>
                <span><strong>Delivery Offer:</strong> Free shipping on orders over $100 (${freeDelivery ? 'this item qualifies!' : 'combine items in cart'}).</span>
              </li>
              <li class="flex items-start gap-2">
                <span class="text-[#388e3c] mt-0.5 flex-shrink-0">
                  <svg class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A.997.997 0 012 10V5a3 3 0 013-3h5c.256 0 .512.098.707.293l7 7zM5 6a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd"/></svg>
                </span>
                <span><strong>Service Guarantee:</strong> ${escapeHtml(product.returnPolicy || '30-day replacement policy')}${product.warrantyInformation ? ` &middot; ${escapeHtml(product.warrantyInformation)}` : ''}.</span>
              </li>
            </ul>
          </div>

          <div class="pt-3 border-t border-[#e4e7ed] flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
            <span class="text-sm font-medium text-[#878787] sm:w-28 flex-shrink-0 pt-1">Delivery</span>
            <div class="space-y-2 flex-1">
              <form id="pincode-form" class="inline-flex items-center border-b-2 border-[#2874f0] pb-1 gap-2 max-w-xs w-full">
                <svg class="w-4 h-4 text-[#2874f0] flex-shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"/>
                </svg>
                <input
                  id="pincode-input"
                  type="text"
                  maxlength="10"
                  placeholder="Enter Delivery Pincode"
                  aria-label="Enter Delivery Pincode"
                  class="w-full text-xs sm:text-sm text-[#212121] placeholder-[#878787] focus:outline-none"
                />
                <button type="submit" class="text-xs font-bold text-[#2874f0] hover:underline cursor-pointer">Check</button>
              </form>
              <p id="pincode-result" class="text-xs text-[#212121]">
                Delivery by <strong class="font-bold">${escapeHtml(getEstimatedDeliveryDate())}</strong> &middot;
                <span class="${freeDelivery ? 'text-[#388e3c] font-semibold' : 'text-[#878787]'}">${freeDelivery ? 'Free Delivery' : 'Standard $7.99 (Free over $100)'}</span>
              </p>
            </div>
          </div>

          <div class="pt-3 border-t border-[#e4e7ed] flex items-center gap-6">
            <label for="detail-qty" class="text-sm font-medium text-[#878787] w-28">Quantity</label>
            <div class="inline-flex items-center gap-2">
              <button type="button" id="qty-decrease" class="w-8 h-8 rounded-full border border-slate-300 bg-white text-[#212121] font-bold hover:bg-slate-50 cursor-pointer" aria-label="Decrease quantity">-</button>
              <input
                id="detail-qty"
                type="number"
                min="1"
                max="${MAX_ITEM_QUANTITY}"
                value="1"
                class="tabular-nums w-14 text-center text-sm font-semibold text-[#212121] border border-slate-300 rounded-lg py-1 focus:outline-none focus:border-[#2874f0]"
              />
              <button type="button" id="qty-increase" class="w-8 h-8 rounded-full border border-slate-300 bg-white text-[#212121] font-bold hover:bg-slate-50 cursor-pointer" aria-label="Increase quantity">+</button>
            </div>
          </div>

          <div class="pt-4 border-t border-[#e4e7ed] flex flex-col sm:flex-row gap-2 sm:gap-6">
            <span class="text-sm font-medium text-[#878787] sm:w-28 flex-shrink-0">Description</span>
            <p class="text-sm text-[#212121] leading-relaxed">${description}</p>
          </div>

          ${renderReviewsSection(product)}
        </div>
      </div>
    </div>
  `;

  const mainImageEl = document.getElementById('pdp-main-image');
  const thumbsWrap = document.getElementById('pdp-thumbnails');
  thumbsWrap?.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-thumb-url]');
    if (!btn || !mainImageEl) return;
    mainImageEl.src = btn.dataset.thumbUrl || '';
    thumbsWrap.querySelectorAll('button[data-thumb-url]').forEach((item) => {
      item.classList.remove('border-[#2874f0]', 'ring-1', 'ring-[#2874f0]');
      item.classList.add('border-slate-200');
    });
    btn.classList.add('border-[#2874f0]', 'ring-1', 'ring-[#2874f0]');
    btn.classList.remove('border-slate-200');
  });

  document.getElementById('pincode-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const pinInput = document.getElementById('pincode-input');
    const pinResult = document.getElementById('pincode-result');
    const code = String(pinInput?.value || '').trim();
    if (!/^[A-Za-z0-9\s-]{4,10}$/.test(code)) {
      if (pinResult) {
        pinResult.innerHTML = `<span class="text-[#ff6161] font-semibold">Please enter a valid 4-10 character pincode / ZIP.</span>`;
      }
      return;
    }
    if (pinResult) {
      pinResult.innerHTML = `<span class="text-[#388e3c] font-semibold">Express delivery available to <strong>${escapeHtml(code)}</strong> by ${escapeHtml(getEstimatedDeliveryDate())} &middot; Cash on Delivery available</span>`;
    }
  });

  const qtyInput = document.getElementById('detail-qty');
  const clampInput = () => {
    const val = Number.parseInt(qtyInput.value, 10);
    const clamped = Number.isFinite(val) ? Math.min(Math.max(val, 1), MAX_ITEM_QUANTITY) : 1;
    qtyInput.value = String(clamped);
    return clamped;
  };

  document.getElementById('qty-decrease')?.addEventListener('click', () => {
    qtyInput.value = String(Math.max(1, clampInput() - 1));
  });

  document.getElementById('qty-increase')?.addEventListener('click', () => {
    qtyInput.value = String(Math.min(MAX_ITEM_QUANTITY, clampInput() + 1));
  });

  qtyInput?.addEventListener('change', clampInput);

  document.getElementById('add-to-cart-btn')?.addEventListener('click', () => {
    const quantity = clampInput();
    addToCart(currentProduct, quantity);
    showToast(`Added ${quantity} item${quantity > 1 ? 's' : ''} to your cart.`);
  });

  document.getElementById('buy-now-btn')?.addEventListener('click', () => {
    const quantity = clampInput();
    addToCart(currentProduct, quantity);
    window.location.href = '/checkout.html';
  });
}

async function initProductPage() {
  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id');

  if (!productId) {
    renderNotFound('No product ID was provided in the URL.');
    return;
  }

  try {
    const product = await getProductById(productId);
    if (!product) {
      renderNotFound('This product does not exist or may have been removed.');
      return;
    }

    currentProduct = product;
    renderProductDetail(product);

    const allProducts = await getProducts().catch(() => []);
    relatedProducts = allProducts
      .filter((item) => item.category === product.category && item.id !== product.id)
      .slice(0, 4);

    if (relatedProducts.length > 0 && relatedSection && relatedGrid) {
      relatedSection.classList.remove('hidden');
      relatedGrid.innerHTML = relatedProducts.map(renderProductCard).join('');
    }
  } catch (error) {
    renderNotFound(error.message || 'Failed to fetch product details.');
  }
}

relatedGrid?.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-add-to-cart]');
  if (!button) return;
  const id = Number(button.dataset.addToCart);
  const product = relatedProducts.find((item) => item.id === id);
  if (!product) return;

  addToCart(product, 1);
  flashAddedFeedback(button);
  showToast('Added similar item to cart.');
});

initProductPage();
