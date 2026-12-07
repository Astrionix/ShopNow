import {
  calculateCartTotals,
  clearCart,
  FREE_SHIPPING_THRESHOLD,
  getCartItems,
  getSavedItems,
  MAX_ITEM_QUANTITY,
  moveSavedToCart,
  removeFromCart,
  removeSavedItem,
  saveItemForLater,
  updateCartQuantity,
} from '../state/cart.js';
import { initLayout } from '../ui/navbar.js';
import { escapeHtml, formatCategoryLabel, formatCurrency } from '../ui/format.js';
import { renderCheckoutStepper } from '../ui/steps.js';
import { showToast } from '../ui/toast.js';

initLayout({ activePage: 'cart' });

const cartRoot = document.getElementById('cart-content');
let confirmClearActive = false;

function renderSavedForLaterSection(savedItems) {
  if (savedItems.length === 0) return '';

  const rowsHtml = savedItems
    .map((item) => {
      const title = escapeHtml(item.title);
      const category = escapeHtml(formatCategoryLabel(item.category));
      const image = escapeHtml(item.image);

      return `
        <article class="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:items-center justify-between border-b border-[#e4e7ed] last:border-b-0">
          <div class="flex items-center gap-4 min-w-0 flex-1">
            <a href="/product.html?id=${encodeURIComponent(item.id)}" class="w-20 h-20 rounded-xl border border-[#e4e7ed] bg-white p-2 flex-shrink-0 flex items-center justify-center">
              <img src="${image}" alt="${title}" class="max-h-full w-auto object-contain" />
            </a>
            <div class="min-w-0 space-y-1">
              <a href="/product.html?id=${encodeURIComponent(item.id)}" class="block text-sm sm:text-base font-medium text-[#212121] hover:text-[#2874f0] transition-colors line-clamp-2">
                ${title}
              </a>
              <p class="text-xs text-[#878787]">Category: ${category}</p>
              <p class="tabular-nums text-sm font-bold text-[#212121]">${formatCurrency(item.price)}</p>
            </div>
          </div>

          <div class="flex items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              data-move-to-cart="${item.id}"
              class="px-5 py-2 rounded-lg text-xs font-bold text-white bg-[#ff9f00] hover:bg-[#f39700] transition-colors cursor-pointer uppercase tracking-wide"
            >
              Move to Cart
            </button>
            <button
              type="button"
              data-remove-saved="${item.id}"
              class="px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wide text-[#212121] hover:text-[#2874f0] transition-colors cursor-pointer"
            >
              Remove
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  return `
    <section class="mt-4 bg-white rounded-2xl border border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden">
      <div class="px-5 py-4 border-b border-[#e4e7ed]">
        <h2 class="text-base font-bold text-[#212121]">Saved For Later (${savedItems.length})</h2>
      </div>
      <div>${rowsHtml}</div>
    </section>
  `;
}

function renderCart() {
  if (!cartRoot) return;

  const items = getCartItems();
  const savedItems = getSavedItems();
  const totals = calculateCartTotals(items);
  const savedSectionHtml = renderSavedForLaterSection(savedItems);

  if (items.length === 0) {
    confirmClearActive = false;
    cartRoot.innerHTML = `
      <div class="bg-white rounded-2xl border border-[#e4e7ed] p-12 text-center shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
        <div class="w-16 h-16 mx-auto rounded-full bg-[#f0f5ff] text-[#2874f0] flex items-center justify-center mb-4">
          <svg class="w-8 h-8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0020 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/>
          </svg>
        </div>
        <h2 class="text-lg font-bold text-[#212121]">Your cart is empty!</h2>
        <p class="text-sm text-[#878787] mt-1">${savedItems.length > 0 ? 'Move a saved item back to your cart or browse new arrivals.' : 'Add items to it now.'}</p>
        <a href="/index.html" class="inline-flex items-center justify-center mt-5 px-10 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 shadow-xs transition-colors">
          Shop now
        </a>
      </div>
      ${savedSectionHtml}
    `;
    return;
  }

  const shippingProgress = Math.min(
    100,
    Math.round((totals.subtotal / FREE_SHIPPING_THRESHOLD) * 100),
  );

  const itemsHtml = items
    .map((item) => {
      const lineTotal = formatCurrency(item.price * item.quantity);
      const title = escapeHtml(item.title);
      const category = escapeHtml(formatCategoryLabel(item.category));
      const image = escapeHtml(item.image);

      return `
        <article class="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:items-start justify-between border-b border-[#e4e7ed] last:border-b-0">
          <div class="flex items-start gap-4 min-w-0 flex-1">
            <a href="/product.html?id=${encodeURIComponent(item.id)}" class="w-24 h-24 rounded-xl border border-[#e4e7ed] bg-white p-2 flex-shrink-0 flex items-center justify-center">
              <img src="${image}" alt="${title}" class="max-h-full w-auto object-contain" />
            </a>
            <div class="min-w-0 space-y-1.5">
              <a href="/product.html?id=${encodeURIComponent(item.id)}" class="block text-sm sm:text-base font-medium text-[#212121] hover:text-[#2874f0] transition-colors line-clamp-2">
                ${title}
              </a>
              <p class="text-xs text-[#878787]">Category: ${category} &middot; <span class="text-[#2874f0] font-semibold">Assured</span></p>
              <div class="flex items-baseline gap-3 pt-1">
                <span class="tabular-nums text-base font-bold text-[#212121]">${lineTotal}</span>
                <span class="tabular-nums text-xs text-[#878787]">(${formatCurrency(item.price)} each)</span>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:pt-1">
            <div class="inline-flex items-center gap-1.5">
              <button
                type="button"
                data-qty-dec="${item.id}"
                ${item.quantity <= 1 ? 'disabled' : ''}
                class="w-7 h-7 rounded-full border border-slate-300 bg-white text-[#212121] font-bold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Decrease quantity"
              >-</button>
              <input
                type="number"
                min="1"
                max="${MAX_ITEM_QUANTITY}"
                value="${item.quantity}"
                data-qty-input="${item.id}"
                class="tabular-nums w-12 text-center text-xs font-bold text-[#212121] border border-slate-300 rounded-lg py-1 focus:outline-none focus:border-[#2874f0]"
                aria-label="Item quantity"
              />
              <button
                type="button"
                data-qty-inc="${item.id}"
                ${item.quantity >= MAX_ITEM_QUANTITY ? 'disabled' : ''}
                class="w-7 h-7 rounded-full border border-slate-300 bg-white text-[#212121] font-bold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Increase quantity"
              >+</button>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                data-save-later="${item.id}"
                class="px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wide text-[#212121] hover:text-[#2874f0] hover:bg-[#f0f5ff] transition-colors cursor-pointer"
              >
                Save for Later
              </button>
              <button
                type="button"
                data-remove-item="${item.id}"
                class="px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wide text-[#212121] hover:text-[#ff6161] hover:bg-rose-50 transition-colors cursor-pointer"
              >
                Remove
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  cartRoot.innerHTML = `
    ${renderCheckoutStepper('cart')}

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div class="lg:col-span-8">
        <section class="bg-white rounded-2xl border border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden">
          <div class="px-5 py-4 border-b border-[#e4e7ed] flex items-center justify-between gap-4">
            <h2 class="text-base font-bold text-[#212121]">My Cart (${totals.itemCount})</h2>
            <button
              type="button"
              id="clear-cart-btn"
              class="px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors cursor-pointer ${
                confirmClearActive
                  ? 'bg-[#ff6161] text-white'
                  : 'text-[#878787] hover:text-[#ff6161] hover:bg-rose-50'
              }"
            >
              ${confirmClearActive ? 'Confirm Clear Cart' : 'Clear Cart'}
            </button>
          </div>

          <div>${itemsHtml}</div>

          <div class="px-5 py-4 bg-white border-t border-[#e4e7ed] shadow-[0_-2px_10px_rgba(0,0,0,0.04)] flex flex-col sm:flex-row items-center justify-between gap-3">
            <a href="/index.html" class="text-sm font-semibold text-[#2874f0] hover:underline">
              &larr; Continue Shopping
            </a>
            <a href="/checkout.html" class="w-full sm:w-auto text-center px-10 py-3.5 rounded-lg text-sm font-bold text-white bg-[#fb641b] hover:bg-[#e85a16] shadow-xs transition-colors uppercase tracking-wide">
              Place Order
            </a>
          </div>
        </section>

        ${savedSectionHtml}
      </div>

      <aside class="lg:col-span-4 bg-white rounded-2xl border border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.04)] sticky top-20 overflow-hidden">
        <div class="px-5 py-4 border-b border-[#e4e7ed]">
          <h2 class="text-sm font-bold uppercase tracking-wider text-[#878787]">Price Details</h2>
        </div>

        <div class="p-5 space-y-4">
          <dl class="space-y-3.5 text-sm text-[#212121]">
            <div class="flex justify-between">
              <dt>Price (${totals.itemCount} items)</dt>
              <dd class="tabular-nums font-medium">${formatCurrency(totals.subtotal)}</dd>
            </div>
            <div class="flex justify-between">
              <dt>Delivery Charges</dt>
              <dd class="tabular-nums font-semibold ${totals.shipping === 0 ? 'text-[#388e3c]' : 'text-[#212121]'}">
                ${totals.shipping === 0 ? 'FREE' : formatCurrency(totals.shipping)}
              </dd>
            </div>
            <div class="flex justify-between">
              <dt>Estimated Tax (8%)</dt>
              <dd class="tabular-nums font-medium">${formatCurrency(totals.tax)}</dd>
            </div>
            <div class="pt-3.5 border-t border-dashed border-slate-300 flex justify-between text-base font-bold text-[#212121]">
              <dt>Total Amount</dt>
              <dd class="tabular-nums">${formatCurrency(totals.total)}</dd>
            </div>
          </dl>

          <div class="pt-3 border-t border-slate-100 space-y-2">
            ${
              totals.qualifiesForFreeShipping
                ? `<p class="text-xs font-bold text-[#388e3c]">You save ${formatCurrency(7.99)} on delivery charges with Free Shipping!</p>`
                : `<p class="text-xs font-semibold text-[#2874f0]">Add ${formatCurrency(totals.freeShippingRemaining)} more to unlock Free Delivery</p>`
            }
            <div class="h-1.5 rounded-full bg-[#f1f3f6] overflow-hidden">
              <div class="h-full rounded-full ${totals.qualifiesForFreeShipping ? 'bg-[#388e3c]' : 'bg-[#2874f0]'} transition-all duration-300" style="width: ${shippingProgress}%"></div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  `;
}

cartRoot?.addEventListener('click', (event) => {
  const decBtn = event.target.closest('button[data-qty-dec]');
  if (decBtn) {
    const id = Number(decBtn.dataset.qtyDec);
    const item = getCartItems().find((i) => i.id === id);
    if (item && item.quantity > 1) {
      updateCartQuantity(id, item.quantity - 1);
      renderCart();
    }
    return;
  }

  const incBtn = event.target.closest('button[data-qty-inc]');
  if (incBtn) {
    const id = Number(incBtn.dataset.qtyInc);
    const item = getCartItems().find((i) => i.id === id);
    if (item) {
      updateCartQuantity(id, item.quantity + 1);
      renderCart();
    }
    return;
  }

  const saveLaterBtn = event.target.closest('button[data-save-later]');
  if (saveLaterBtn) {
    const id = Number(saveLaterBtn.dataset.saveLater);
    saveItemForLater(id);
    confirmClearActive = false;
    showToast('Item saved for later.', 'info');
    renderCart();
    return;
  }

  const moveCartBtn = event.target.closest('button[data-move-to-cart]');
  if (moveCartBtn) {
    const id = Number(moveCartBtn.dataset.moveToCart);
    moveSavedToCart(id);
    showToast('Moved item back to your cart.');
    renderCart();
    return;
  }

  const removeSavedBtn = event.target.closest('button[data-remove-saved]');
  if (removeSavedBtn) {
    const id = Number(removeSavedBtn.dataset.removeSaved);
    removeSavedItem(id);
    showToast('Removed saved item.', 'info');
    renderCart();
    return;
  }

  const removeBtn = event.target.closest('button[data-remove-item]');
  if (removeBtn) {
    const id = Number(removeBtn.dataset.removeItem);
    removeFromCart(id);
    confirmClearActive = false;
    showToast('Successfully removed item from your cart.', 'info');
    renderCart();
    return;
  }

  const clearBtn = event.target.closest('#clear-cart-btn');
  if (clearBtn) {
    if (!confirmClearActive) {
      confirmClearActive = true;
      renderCart();
      return;
    }
    clearCart();
    confirmClearActive = false;
    showToast('Cart cleared.', 'info');
    renderCart();
  }
});

cartRoot?.addEventListener('change', (event) => {
  const qtyInput = event.target.closest('input[data-qty-input]');
  if (!qtyInput) return;
  const id = Number(qtyInput.dataset.qtyInput);
  const parsed = Number.parseInt(qtyInput.value, 10);
  updateCartQuantity(id, Number.isFinite(parsed) && parsed > 0 ? parsed : 1);
  renderCart();
});

window.addEventListener('shopnow:auth-change', renderCart);

renderCart();
