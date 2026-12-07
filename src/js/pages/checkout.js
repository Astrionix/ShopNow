import { getCurrentUser } from '../state/auth.js';
import { calculateCartTotals, clearCart, getCartItems } from '../state/cart.js';
import { createOrder } from '../state/orders.js';
import { validateCheckoutData } from '../state/validation.js';
import { initLayout } from '../ui/navbar.js';
import { escapeHtml, formatCurrency } from '../ui/format.js';
import { renderCheckoutStepper } from '../ui/steps.js';

initLayout({ activePage: 'cart' });

const root = document.getElementById('checkout-content');
const touchedFields = new Set();
let hasAttemptedSubmit = false;

function formatCardNumberInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiryInput(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function renderAuthGate() {
  if (!root) return;
  const redirectParam = encodeURIComponent('/checkout.html');
  root.innerHTML = `
    ${renderCheckoutStepper('checkout')}
    <div class="bg-white rounded-2xl border border-[#e4e7ed] p-10 text-center max-w-lg mx-auto shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
      <div class="w-14 h-14 mx-auto rounded-full bg-[#f0f5ff] text-[#2874f0] flex items-center justify-center mb-4">
        <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
        </svg>
      </div>
      <h2 class="text-lg font-bold text-[#212121]">Login or Signup to Checkout</h2>
      <p class="text-sm text-[#878787] mt-1.5">Your cart items are saved. Sign in so we can dispatch your order and generate your receipt.</p>
      <div class="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
        <a href="/login.html?redirect=${redirectParam}" class="px-8 py-2.5 rounded-lg text-sm font-bold text-white bg-[#fb641b] hover:bg-[#e85a16] transition-colors uppercase">
          Login
        </a>
        <a href="/register.html?redirect=${redirectParam}" class="px-8 py-2.5 rounded-lg text-sm font-bold text-[#2874f0] bg-[#f0f5ff] hover:bg-blue-100 transition-colors uppercase">
          Create Account
        </a>
      </div>
    </div>
  `;
}

function renderEmptyCart() {
  if (!root) return;
  root.innerHTML = `
    <div class="bg-white rounded-2xl border border-[#e4e7ed] p-10 text-center max-w-lg mx-auto shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
      <h2 class="text-lg font-bold text-[#212121]">Your cart is empty</h2>
      <p class="text-sm text-[#878787] mt-2">Add products to your cart before proceeding to checkout.</p>
      <a href="/index.html" class="inline-flex items-center justify-center mt-6 px-8 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors">
        Shop Now
      </a>
    </div>
  `;
}

function readFormData(form) {
  const formData = new FormData(form);
  return {
    fullName: String(formData.get('fullName') || ''),
    email: String(formData.get('email') || ''),
    phone: String(formData.get('phone') || ''),
    address: String(formData.get('address') || ''),
    city: String(formData.get('city') || ''),
    state: String(formData.get('state') || ''),
    postalCode: String(formData.get('postalCode') || ''),
    country: String(formData.get('country') || ''),
    paymentMethod: String(formData.get('paymentMethod') || 'card'),
    cardName: String(formData.get('cardName') || ''),
    cardNumber: String(formData.get('cardNumber') || ''),
    cardExpiry: String(formData.get('cardExpiry') || ''),
    cardCvv: String(formData.get('cardCvv') || ''),
  };
}

function applyFieldErrors(form, errors, showAll = false) {
  const fields = form.querySelectorAll('[data-field]');
  fields.forEach((input) => {
    const name = input.getAttribute('name');
    const errorEl = form.querySelector(`[data-error-for="${name}"]`);
    const shouldShow = showAll || touchedFields.has(name);
    const errorMsg = shouldShow ? errors[name] : '';

    if (errorMsg) {
      input.classList.add('border-[#ff6161]', 'focus:border-[#ff6161]');
      input.classList.remove('border-slate-300', 'focus:border-[#2874f0]');
      input.setAttribute('aria-invalid', 'true');
      if (errorEl) {
        errorEl.textContent = errorMsg;
        errorEl.classList.remove('hidden');
      }
    } else {
      input.classList.remove('border-[#ff6161]', 'focus:border-[#ff6161]');
      input.classList.add('border-slate-300', 'focus:border-[#2874f0]');
      input.removeAttribute('aria-invalid');
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.add('hidden');
      }
    }
  });
}

function renderField({ id, name, label, type = 'text', value = '', placeholder = '', autocomplete = '', maxLength = '' }) {
  return `
    <div>
      <label for="${id}" class="block text-xs font-semibold text-[#878787] mb-1">${label}</label>
      <input
        id="${id}"
        name="${name}"
        type="${type}"
        value="${escapeHtml(value)}"
        placeholder="${escapeHtml(placeholder)}"
        ${autocomplete ? `autocomplete="${autocomplete}"` : ''}
        ${maxLength ? `maxlength="${maxLength}"` : ''}
        data-field
        class="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#212121] placeholder-[#878787] focus:outline-none focus:border-[#2874f0] transition-colors"
      />
      <p data-error-for="${name}" class="hidden mt-1 text-xs font-medium text-[#ff6161]"></p>
    </div>
  `;
}

function renderCheckoutPage() {
  if (!root) return;
  const user = getCurrentUser();
  if (!user) {
    renderAuthGate();
    return;
  }

  const items = getCartItems();
  if (items.length === 0) {
    renderEmptyCart();
    return;
  }

  const totals = calculateCartTotals(items);
  const summaryItemsHtml = items
    .map(
      (item) => `
      <div class="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-b-0">
        <div class="flex items-center gap-3 min-w-0">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="w-10 h-10 rounded-lg border border-[#e4e7ed] object-contain p-1 bg-white flex-shrink-0" />
          <div class="min-w-0">
            <p class="text-xs font-medium text-[#212121] truncate">${escapeHtml(item.title)}</p>
            <p class="tabular-nums text-[11px] text-[#878787]">Qty: ${item.quantity} &times; ${formatCurrency(item.price)}</p>
          </div>
        </div>
        <span class="tabular-nums text-xs font-bold text-[#212121] flex-shrink-0">${formatCurrency(item.price * item.quantity)}</span>
      </div>
    `,
    )
    .join('');

  root.innerHTML = `
    ${renderCheckoutStepper('checkout')}

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <form id="checkout-form" novalidate class="lg:col-span-8 space-y-4">
        <div id="checkout-form-banner" class="hidden rounded-xl border border-[#ff6161] bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"></div>

        <section class="bg-white rounded-2xl border border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.04)] px-5 py-4 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <span class="w-6 h-6 rounded-md bg-[#f0f5ff] text-[#2874f0] text-xs font-bold flex items-center justify-center">1</span>
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-[#878787] flex items-center gap-1.5">
                LOGIN
                <svg class="w-3.5 h-3.5 text-[#2874f0]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
              </p>
              <p class="text-sm font-semibold text-[#212121] mt-0.5">${escapeHtml(user.fullName)} <span class="font-normal text-[#878787]">(${escapeHtml(user.email)})</span></p>
            </div>
          </div>
        </section>

        <section class="bg-white rounded-2xl border border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden">
          <div class="bg-[#2874f0] text-white px-5 py-3.5 flex items-center gap-3">
            <span class="w-6 h-6 rounded-md bg-white text-[#2874f0] text-xs font-bold flex items-center justify-center">2</span>
            <h2 class="text-sm font-bold uppercase tracking-wider">Delivery Address</h2>
          </div>

          <div class="p-5 sm:p-6 space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${renderField({ id: 'fullName', name: 'fullName', label: 'Full Name', value: user.fullName, placeholder: 'Jane Doe', autocomplete: 'name' })}
              ${renderField({ id: 'email', name: 'email', label: 'Email Address', type: 'email', value: user.email, placeholder: 'jane@example.com', autocomplete: 'email' })}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${renderField({ id: 'phone', name: 'phone', label: '10-Digit Mobile / Phone Number', type: 'tel', placeholder: '+1 (555) 234-5678', autocomplete: 'tel' })}
              <div>
                <label for="country" class="block text-xs font-semibold text-[#878787] mb-1">Country</label>
                <select id="country" name="country" data-field class="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#212121] bg-white focus:outline-none focus:border-[#2874f0]">
                  <option value="United States">United States</option>
                  <option value="Canada">Canada</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="India">India</option>
                  <option value="Australia">Australia</option>
                  <option value="Germany">Germany</option>
                </select>
                <p data-error-for="country" class="hidden mt-1 text-xs font-medium text-[#ff6161]"></p>
              </div>
            </div>

            ${renderField({ id: 'address', name: 'address', label: 'Address (Area and Street)', placeholder: '742 Evergreen Terrace, Apt 4B', autocomplete: 'street-address' })}

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              ${renderField({ id: 'city', name: 'city', label: 'City / District', placeholder: 'Springfield', autocomplete: 'address-level2' })}
              ${renderField({ id: 'state', name: 'state', label: 'State / Province', placeholder: 'CA', autocomplete: 'address-level1' })}
              ${renderField({ id: 'postalCode', name: 'postalCode', label: 'Pincode / ZIP Code', placeholder: '94107', autocomplete: 'postal-code', maxLength: '10' })}
            </div>
          </div>
        </section>

        <section class="bg-white rounded-2xl border border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.04)] overflow-hidden">
          <div class="bg-[#2874f0] text-white px-5 py-3.5 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="w-6 h-6 rounded-md bg-white text-[#2874f0] text-xs font-bold flex items-center justify-center">3</span>
              <h2 class="text-sm font-bold uppercase tracking-wider">Payment Options</h2>
            </div>
            <button type="button" id="fill-demo-card-btn" class="px-3 py-1 rounded-md text-[11px] font-bold bg-[#ffe500] text-[#212121] hover:bg-yellow-300 transition-colors cursor-pointer">
              Use Demo Card
            </button>
          </div>

          <div class="p-5 sm:p-6 space-y-4">
            <div class="space-y-3">
              <label class="flex items-center gap-3 rounded-xl border border-[#e4e7ed] p-4 cursor-pointer has-[:checked]:bg-[#f0f5ff] has-[:checked]:border-[#2874f0]">
                <input type="radio" name="paymentMethod" value="card" checked class="text-[#2874f0] focus:ring-[#2874f0]" />
                <div>
                  <p class="text-sm font-semibold text-[#212121]">Credit / Debit / ATM Card</p>
                  <p class="text-xs text-[#878787]">Test card: <code class="px-1.5 py-0.5 bg-slate-100 rounded">4242 4242 4242 4242</code> &middot; future <code class="px-1.5 py-0.5 bg-slate-100 rounded">MM/YY</code></p>
                </div>
              </label>

              <div id="card-fields" class="pl-2 sm:pl-7 space-y-4 py-2">
                ${renderField({ id: 'cardName', name: 'cardName', label: 'Name on Card', value: user.fullName, placeholder: 'Jane Doe', autocomplete: 'cc-name' })}
                ${renderField({ id: 'cardNumber', name: 'cardNumber', label: 'Enter Card Number', placeholder: '4242 4242 4242 4242', autocomplete: 'cc-number', maxLength: '23' })}
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  ${renderField({ id: 'cardExpiry', name: 'cardExpiry', label: 'Valid Thru (MM/YY)', placeholder: '12/28', autocomplete: 'cc-exp', maxLength: '5' })}
                  ${renderField({ id: 'cardCvv', name: 'cardCvv', label: 'CVV', type: 'password', placeholder: '123', autocomplete: 'cc-csc', maxLength: '4' })}
                </div>
              </div>

              <label class="flex items-center gap-3 rounded-xl border border-[#e4e7ed] p-4 cursor-pointer has-[:checked]:bg-[#f0f5ff] has-[:checked]:border-[#2874f0]">
                <input type="radio" name="paymentMethod" value="cod" class="text-[#2874f0] focus:ring-[#2874f0]" />
                <div>
                  <p class="text-sm font-semibold text-[#212121]">Cash on Delivery</p>
                  <p class="text-xs text-[#878787]">Pay with cash when your order arrives</p>
                </div>
              </label>
            </div>

            <div class="pt-4 border-t border-[#e4e7ed] flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <a href="/cart.html" class="text-sm font-semibold text-[#2874f0] hover:underline">
                &larr; Back to Cart
              </a>
              <button type="submit" class="tabular-nums w-full sm:w-auto px-10 py-3.5 rounded-lg text-sm font-bold text-white bg-[#fb641b] hover:bg-[#e85a16] shadow-xs transition-colors cursor-pointer uppercase tracking-wide">
                Confirm Order &middot; ${formatCurrency(totals.total)}
              </button>
            </div>
          </div>
        </section>
      </form>

      <aside class="lg:col-span-4 bg-white rounded-2xl border border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.04)] sticky top-20 overflow-hidden">
        <div class="px-5 py-4 border-b border-[#e4e7ed]">
          <h2 class="text-sm font-bold uppercase tracking-wider text-[#878787]">Price Details (${totals.itemCount} items)</h2>
        </div>

        <div class="p-5 space-y-4">
          <div class="max-h-60 overflow-y-auto pr-1">${summaryItemsHtml}</div>
          <dl class="space-y-3 pt-3 border-t border-[#e4e7ed] text-sm text-[#212121]">
            <div class="flex justify-between">
              <dt>Price</dt>
              <dd class="tabular-nums font-medium">${formatCurrency(totals.subtotal)}</dd>
            </div>
            <div class="flex justify-between">
              <dt>Delivery Charges</dt>
              <dd class="tabular-nums font-semibold ${totals.shipping === 0 ? 'text-[#388e3c]' : 'text-[#212121]'}">${totals.shipping === 0 ? 'FREE' : formatCurrency(totals.shipping)}</dd>
            </div>
            <div class="flex justify-between">
              <dt>Tax (8%)</dt>
              <dd class="tabular-nums font-medium">${formatCurrency(totals.tax)}</dd>
            </div>
            <div class="pt-3 border-t border-dashed border-slate-300 flex justify-between text-base font-bold text-[#212121]">
              <dt>Total Payable</dt>
              <dd class="tabular-nums">${formatCurrency(totals.total)}</dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  `;

  const form = document.getElementById('checkout-form');
  const cardFields = document.getElementById('card-fields');
  const banner = document.getElementById('checkout-form-banner');
  const cardNumberInput = document.getElementById('cardNumber');
  const cardExpiryInput = document.getElementById('cardExpiry');
  const cardCvvInput = document.getElementById('cardCvv');
  const fillDemoBtn = document.getElementById('fill-demo-card-btn');

  fillDemoBtn?.addEventListener('click', () => {
    const cardRadio = form?.querySelector('input[name="paymentMethod"][value="card"]');
    if (cardRadio) cardRadio.checked = true;
    cardFields?.classList.remove('hidden');
    if (cardNumberInput) cardNumberInput.value = '4242 4242 4242 4242';
    if (cardExpiryInput) cardExpiryInput.value = '12/28';
    if (cardCvvInput) cardCvvInput.value = '424';
    const { errors } = validateCheckoutData(readFormData(form));
    applyFieldErrors(form, errors, hasAttemptedSubmit);
  });

  cardNumberInput?.addEventListener('input', (event) => {
    event.target.value = formatCardNumberInput(event.target.value);
  });

  cardExpiryInput?.addEventListener('input', (event) => {
    event.target.value = formatExpiryInput(event.target.value);
  });

  form?.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
    radio.addEventListener('change', (event) => {
      const isCard = event.target.value === 'card';
      cardFields?.classList.toggle('hidden', !isCard);
      fillDemoBtn?.classList.toggle('hidden', !isCard);
      const { errors } = validateCheckoutData(readFormData(form));
      applyFieldErrors(form, errors, hasAttemptedSubmit);
    });
  });

  form?.addEventListener('blur', (event) => {
    const field = event.target.closest('[data-field]');
    if (!field) return;
    touchedFields.add(field.getAttribute('name'));
    const { errors } = validateCheckoutData(readFormData(form));
    applyFieldErrors(form, errors, hasAttemptedSubmit);
  }, true);

  form?.addEventListener('input', (event) => {
    const field = event.target.closest('[data-field]');
    if (!field) return;
    const name = field.getAttribute('name');
    if (touchedFields.has(name) || hasAttemptedSubmit) {
      const { errors } = validateCheckoutData(readFormData(form));
      applyFieldErrors(form, errors, hasAttemptedSubmit);
    }
  });

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    hasAttemptedSubmit = true;

    const data = readFormData(form);
    const { valid, errors } = validateCheckoutData(data);
    applyFieldErrors(form, errors, true);

    if (!valid) {
      if (banner) {
        banner.textContent = 'Please check the highlighted delivery or payment fields before placing your order.';
        banner.classList.remove('hidden');
      }
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      firstInvalid?.focus();
      return;
    }

    banner?.classList.add('hidden');
    const digits = data.cardNumber.replace(/\D/g, '');
    const payment =
      data.paymentMethod === 'card'
        ? {
            method: 'card',
            label: `Credit / Debit Card (•••• ${digits.slice(-4)})`,
            last4: digits.slice(-4),
          }
        : {
            method: 'cod',
            label: 'Cash on Delivery',
          };

    const order = createOrder({
      user,
      items,
      pricing: totals,
      shippingAddress: {
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        city: data.city.trim(),
        state: data.state.trim(),
        postalCode: data.postalCode.trim(),
        country: data.country.trim(),
      },
      payment,
    });

    clearCart();
    window.location.href = `/receipt.html?orderId=${encodeURIComponent(order.orderId)}`;
  });
}

window.addEventListener('shopnow:auth-change', renderCheckoutPage);
renderCheckoutPage();
