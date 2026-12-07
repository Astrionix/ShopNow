import { getCurrentUser } from '../state/auth.js';
import { getLastOrderId, getOrderById } from '../state/orders.js';
import { initLayout } from '../ui/navbar.js';
import { escapeHtml, formatCurrency, formatDateTime } from '../ui/format.js';
import { renderCheckoutStepper } from '../ui/steps.js';

initLayout({ activePage: 'orders' });

const root = document.getElementById('receipt-content');

function renderMessageCard({ title, message, ctaHref, ctaLabel }) {
  if (!root) return;
  root.innerHTML = `
    <div class="bg-white rounded-2xl border border-[#e4e7ed] p-10 text-center max-w-lg mx-auto shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
      <h1 class="text-xl font-bold text-[#212121]">${escapeHtml(title)}</h1>
      <p class="text-sm text-[#878787] mt-2">${escapeHtml(message)}</p>
      <a href="${ctaHref}" class="inline-flex items-center justify-center mt-6 px-8 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors">
        ${escapeHtml(ctaLabel)}
      </a>
    </div>
  `;
}

function renderReceipt() {
  if (!root) return;
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get('orderId') || getLastOrderId();

  if (!orderId) {
    renderMessageCard({
      title: 'No Order Receipt Selected',
      message: 'We could not find a recent order receipt to display.',
      ctaHref: '/orders.html',
      ctaLabel: 'View My Orders',
    });
    return;
  }

  const order = getOrderById(orderId);
  if (!order) {
    renderMessageCard({
      title: 'Order Not Found',
      message: `No order matching reference "${orderId}" was found in this browser.`,
      ctaHref: '/orders.html',
      ctaLabel: 'Go to My Orders',
    });
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    const redirect = encodeURIComponent(`/receipt.html?orderId=${orderId}`);
    renderMessageCard({
      title: 'Login to view your receipt',
      message: 'For your privacy, please sign in with the account that placed this order.',
      ctaHref: `/login.html?redirect=${redirect}`,
      ctaLabel: 'Login',
    });
    return;
  }

  if (order.userId !== user.userId) {
    renderMessageCard({
      title: 'Access Denied',
      message: 'This receipt belongs to a different account.',
      ctaHref: '/orders.html',
      ctaLabel: 'View Your Orders',
    });
    return;
  }

  document.title = `Receipt ${order.orderId} — ShopNow`;

  const itemsRows = order.items
    .map(
      (item) => `
      <tr class="border-b border-slate-100 last:border-b-0">
        <td class="py-3.5 pr-4">
          <div class="flex items-center gap-3">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="w-12 h-12 rounded-lg border border-[#e4e7ed] object-contain p-1 bg-white flex-shrink-0" />
            <div>
              <p class="text-sm font-medium text-[#212121]">${escapeHtml(item.title)}</p>
              <p class="tabular-nums text-xs text-[#878787]">Unit Price: ${formatCurrency(item.price)}</p>
            </div>
          </div>
        </td>
        <td class="tabular-nums py-3.5 px-3 text-center text-sm font-medium text-[#212121]">${item.quantity}</td>
        <td class="tabular-nums py-3.5 pl-3 text-right text-sm font-bold text-[#212121]">${formatCurrency(item.price * item.quantity)}</td>
      </tr>
    `,
    )
    .join('');

  const addr = order.shippingAddress;

  root.innerHTML = `
    <div class="max-w-4xl mx-auto space-y-4">
      ${renderCheckoutStepper('receipt')}

      <div class="bg-white rounded-2xl border border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-[#388e3c]">
        <div class="flex items-start gap-3.5">
          <div class="w-10 h-10 rounded-full bg-[#388e3c] text-white flex items-center justify-center flex-shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
            </svg>
          </div>
          <div>
            <h1 class="text-lg sm:text-xl font-bold text-[#212121]">Order placed for ${formatCurrency(order.pricing.total)}!</h1>
            <p class="text-sm text-[#878787] mt-0.5">Order ID <code class="font-mono font-bold text-[#2874f0]">${escapeHtml(order.orderId)}</code> is confirmed.</p>
          </div>
        </div>
        <span class="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#388e3c] border border-emerald-200">
          <span class="w-2 h-2 rounded-full bg-[#388e3c]"></span>
          ${escapeHtml(order.status)}
        </span>
      </div>

      <article class="bg-white rounded-2xl border border-[#e4e7ed] p-6 sm:p-8 shadow-[0_1px_4px_rgba(0,0,0,0.04)] space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#e4e7ed]">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#878787]">Order Invoice / Receipt</p>
            <p class="font-mono text-lg font-bold text-[#212121] mt-0.5">${escapeHtml(order.orderId)}</p>
          </div>
          <div class="sm:text-right text-sm text-[#878787]">
            <p>Ordered on <strong class="text-[#212121]">${escapeHtml(formatDateTime(order.createdAt))}</strong></p>
            <p class="text-xs mt-0.5">${escapeHtml(order.customerEmail)}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div class="bg-[#f1f3f6]/70 border border-[#e4e7ed] rounded-xl p-4 space-y-1">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#878787] mb-2">Delivery Address</p>
            <p class="font-bold text-[#212121]">${escapeHtml(addr.fullName)}</p>
            <p class="text-[#212121]">${escapeHtml(addr.address)}</p>
            <p class="text-[#212121]">${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} - ${escapeHtml(addr.postalCode)}</p>
            <p class="text-[#212121]">${escapeHtml(addr.country)}</p>
            <p class="text-[#878787] pt-1 text-xs font-medium">Phone: ${escapeHtml(addr.phone)}</p>
          </div>

          <div class="bg-[#f1f3f6]/70 border border-[#e4e7ed] rounded-xl p-4 space-y-1.5">
            <p class="text-[11px] font-bold uppercase tracking-wider text-[#878787] mb-2">Payment Details</p>
            <p class="font-bold text-[#212121]">${escapeHtml(order.payment.label)}</p>
            <p class="text-[#878787]">Items purchased: <strong class="text-[#212121]">${order.pricing.itemCount}</strong></p>
            <p class="text-[#878787]">Total amount: <strong class="tabular-nums text-[#212121]">${formatCurrency(order.pricing.total)}</strong></p>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-[#e4e7ed] text-xs font-bold uppercase tracking-wider text-[#878787]">
                <th class="py-2.5 pr-4">Item</th>
                <th class="py-2.5 px-3 text-center">Qty</th>
                <th class="py-2.5 pl-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>${itemsRows}</tbody>
          </table>
        </div>

        <dl class="space-y-2 pt-4 border-t border-[#e4e7ed] text-sm max-w-xs ml-auto">
          <div class="flex justify-between text-[#212121]">
            <dt>Price</dt>
            <dd class="tabular-nums font-medium">${formatCurrency(order.pricing.subtotal)}</dd>
          </div>
          <div class="flex justify-between text-[#212121]">
            <dt>Delivery Charges</dt>
            <dd class="tabular-nums font-semibold ${order.pricing.shipping === 0 ? 'text-[#388e3c]' : ''}">${order.pricing.shipping === 0 ? 'FREE' : formatCurrency(order.pricing.shipping)}</dd>
          </div>
          <div class="flex justify-between text-[#212121]">
            <dt>Tax (8%)</dt>
            <dd class="tabular-nums font-medium">${formatCurrency(order.pricing.tax)}</dd>
          </div>
          <div class="pt-2 border-t border-dashed border-slate-300 flex justify-between text-base font-bold text-[#212121]">
            <dt>Total Paid</dt>
            <dd class="tabular-nums">${formatCurrency(order.pricing.total)}</dd>
          </div>
        </dl>
      </article>

      <div class="no-print flex flex-wrap items-center justify-between gap-3">
        <button type="button" id="print-receipt-btn" class="px-6 py-2.5 rounded-lg text-sm font-bold text-[#212121] bg-white border border-slate-300 hover:bg-slate-50 shadow-xs transition-colors cursor-pointer uppercase">
          Print Invoice
        </button>
        <div class="flex flex-wrap items-center gap-3">
          <a href="/orders.html" class="px-6 py-2.5 rounded-lg text-sm font-bold text-[#2874f0] bg-white border border-[#2874f0] hover:bg-[#f0f5ff] transition-colors uppercase">
            My Orders
          </a>
          <a href="/index.html" class="px-8 py-2.5 rounded-lg text-sm font-bold text-white bg-[#fb641b] hover:bg-[#e85a16] shadow-xs transition-colors uppercase">
            Continue Shopping
          </a>
        </div>
      </div>
    </div>
  `;

  document.getElementById('print-receipt-btn')?.addEventListener('click', () => {
    window.print();
  });
}

window.addEventListener('shopnow:auth-change', renderReceipt);
renderReceipt();
