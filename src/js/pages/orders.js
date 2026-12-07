import { getCurrentUser } from '../state/auth.js';
import { addToCart } from '../state/cart.js';
import { getOrdersByUser } from '../state/orders.js';
import { initLayout } from '../ui/navbar.js';
import { escapeHtml, formatCurrency, formatDateTime } from '../ui/format.js';
import { showToast } from '../ui/toast.js';

initLayout({ activePage: 'orders' });

const root = document.getElementById('orders-content');
const searchInput = document.getElementById('orders-search-input');

let currentOrders = [];
let orderQuery = '';

function renderOrders() {
  if (!root) return;
  const user = getCurrentUser();

  if (!user) {
    const redirect = encodeURIComponent('/orders.html');
    root.innerHTML = `
      <div class="bg-white rounded-2xl border border-[#e4e7ed] p-10 text-center max-w-lg mx-auto shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
        <h2 class="text-lg font-bold text-[#212121]">Login to view your orders</h2>
        <p class="text-sm text-[#878787] mt-2">Access past receipts, delivery addresses, and reorder items in one click.</p>
        <div class="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <a href="/login.html?redirect=${redirect}" class="px-8 py-2.5 rounded-lg text-sm font-bold text-white bg-[#fb641b] hover:bg-[#e85a16] transition-colors uppercase">
            Login
          </a>
          <a href="/register.html?redirect=${redirect}" class="px-8 py-2.5 rounded-lg text-sm font-bold text-[#2874f0] bg-[#f0f5ff] hover:bg-blue-100 transition-colors uppercase">
            Create Account
          </a>
        </div>
      </div>
    `;
    return;
  }

  currentOrders = getOrdersByUser(user.userId);

  if (currentOrders.length === 0) {
    root.innerHTML = `
      <div class="bg-white rounded-2xl border border-[#e4e7ed] p-12 text-center max-w-lg mx-auto shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
        <h2 class="text-lg font-bold text-[#212121]">You have no orders yet</h2>
        <p class="text-sm text-[#878787] mt-1">Once you place an order, your receipts and items will appear here.</p>
        <a href="/index.html" class="inline-flex items-center justify-center mt-6 px-8 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors">
          Start Shopping
        </a>
      </div>
    `;
    return;
  }

  const q = orderQuery.trim().toLowerCase();
  const filteredOrders = q
    ? currentOrders.filter(
        (order) =>
          order.orderId.toLowerCase().includes(q) ||
          order.items.some((item) => item.title.toLowerCase().includes(q)),
      )
    : currentOrders;

  if (filteredOrders.length === 0) {
    root.innerHTML = `
      <div class="bg-white rounded-2xl border border-[#e4e7ed] p-10 text-center max-w-md mx-auto shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
        <p class="text-base font-bold text-[#212121]">No matching orders found</p>
        <p class="text-sm text-[#878787] mt-1">Try searching with a different order ID or product title.</p>
        <button type="button" id="clear-orders-search" class="mt-4 px-5 py-2 rounded-lg text-xs font-bold text-white bg-[#2874f0] hover:bg-blue-700 cursor-pointer">
          Show All Orders
        </button>
      </div>
    `;
    document.getElementById('clear-orders-search')?.addEventListener('click', () => {
      orderQuery = '';
      if (searchInput) searchInput.value = '';
      renderOrders();
    });
    return;
  }

  root.innerHTML = `
    <div class="space-y-3">
      ${filteredOrders
        .map((order) => {
          const itemPreviews = order.items
            .slice(0, 4)
            .map(
              (item) => `
              <div class="flex items-center gap-3 bg-[#f1f3f6]/70 rounded-xl px-3 py-2 border border-[#e4e7ed]">
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="w-10 h-10 rounded-lg bg-white p-1 object-contain border border-slate-200 flex-shrink-0" />
                <div class="min-w-0">
                  <p class="text-xs font-medium text-[#212121] truncate max-w-[14rem]">${escapeHtml(item.title)}</p>
                  <p class="tabular-nums text-[11px] text-[#878787]">Qty: ${item.quantity} &middot; ${formatCurrency(item.price)}</p>
                </div>
              </div>
            `,
            )
            .join('');

          const extraCount = order.items.length > 4 ? order.items.length - 4 : 0;

          return `
            <article class="bg-white rounded-2xl border border-[#e4e7ed] p-4 sm:p-5 shadow-[0_1px_4px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow space-y-4">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                <div class="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
                  <div>
                    <p class="text-[11px] font-bold uppercase tracking-wider text-[#878787]">Order ID</p>
                    <p class="font-mono font-bold text-[#2874f0] mt-0.5">${escapeHtml(order.orderId)}</p>
                  </div>
                  <div>
                    <p class="text-[11px] font-bold uppercase tracking-wider text-[#878787]">Ordered On</p>
                    <p class="font-medium text-[#212121] mt-0.5">${escapeHtml(formatDateTime(order.createdAt))}</p>
                  </div>
                  <div>
                    <p class="text-[11px] font-bold uppercase tracking-wider text-[#878787]">Total Amount</p>
                    <p class="tabular-nums font-bold text-[#212121] mt-0.5">${formatCurrency(order.pricing.total)}</p>
                  </div>
                  <div>
                    <p class="text-[11px] font-bold uppercase tracking-wider text-[#878787]">Ship To</p>
                    <p class="font-medium text-[#212121] mt-0.5">${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.country)}</p>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#388e3c] border border-emerald-200">
                  <span class="w-2 h-2 rounded-full bg-[#388e3c]"></span>
                  ${escapeHtml(order.status)}
                </span>
              </div>

              <div class="flex flex-wrap gap-3">
                ${itemPreviews}
                ${extraCount > 0 ? `<div class="flex items-center px-3 py-2 text-xs font-semibold text-[#878787] bg-[#f1f3f6] rounded-xl">+${extraCount} more item${extraCount > 1 ? 's' : ''}</div>` : ''}
              </div>

              <div class="pt-2 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  data-reorder-id="${escapeHtml(order.orderId)}"
                  class="px-5 py-2 rounded-lg text-xs font-bold text-white bg-[#ff9f00] hover:bg-[#f39700] transition-colors cursor-pointer uppercase tracking-wide"
                >
                  Buy Again
                </button>
                <a
                  href="/receipt.html?orderId=${encodeURIComponent(order.orderId)}"
                  class="px-5 py-2 rounded-lg text-xs font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors uppercase tracking-wide"
                >
                  View Receipt
                </a>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

searchInput?.addEventListener('input', (event) => {
  orderQuery = event.target.value;
  renderOrders();
});

root?.addEventListener('click', (event) => {
  const reorderBtn = event.target.closest('button[data-reorder-id]');
  if (!reorderBtn) return;

  const orderId = reorderBtn.dataset.reorderId;
  const order = currentOrders.find((o) => o.orderId === orderId);
  if (!order) return;

  order.items.forEach((item) => addToCart(item, item.quantity));
  showToast(`Added ${order.pricing.itemCount} item(s) from ${order.orderId} to cart.`);
});

window.addEventListener('shopnow:auth-change', renderOrders);
renderOrders();
