import { getCategories, getProducts } from '../api/fakeStore.js';
import { getCurrentUser, logoutUser } from '../state/auth.js';
import { getCartCount } from '../state/cart.js';
import { escapeHtml, formatCategoryLabel, formatCurrency } from './format.js';
import { showToast } from './toast.js';

const PROTECTED_PATHS = ['/checkout.html', '/orders.html'];

function buildNavLink(href, label, activeKey, key) {
  const isActive = activeKey === key;
  const classes = isActive
    ? 'text-[#2874f0] bg-[#f0f5ff] font-semibold'
    : 'text-[#212121] hover:text-[#2874f0] hover:bg-slate-50 font-medium';
  return `<a href="${href}" class="px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${classes}">${label}</a>`;
}

function getInitialSearchValue() {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return params.get('q') || '';
}

function renderHeader(activePage) {
  const header = document.getElementById('site-header');
  if (!header) return;

  const user = getCurrentUser();
  const cartCount = getCartCount();
  const firstName = user ? user.fullName.split(' ')[0] : '';
  const initialQuery = escapeHtml(getInitialSearchValue());

  const authSectionDesktop = user
    ? `
      <div class="flex items-center gap-2">
        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f0f5ff] text-[#2874f0] text-sm font-semibold">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
          </svg>
          <span class="max-w-[7rem] truncate">${escapeHtml(firstName)}</span>
        </div>
        <button type="button" data-action="logout" class="px-3 py-2 rounded-lg text-xs font-semibold text-[#878787] hover:text-[#ff6161] hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap">
          Logout
        </button>
      </div>
    `
    : `
      <a href="/login.html" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-[#212121] hover:bg-[#2874f0] hover:text-white transition-colors whitespace-nowrap group">
        <svg class="w-4.5 h-4.5 text-[#212121] group-hover:text-white transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        <span>Login</span>
      </a>
    `;

  const authSectionMobile = user
    ? `
      <div class="pt-3 border-t border-slate-200 flex items-center justify-between text-[#212121]">
        <span class="text-sm font-medium">Hi, <strong>${escapeHtml(user.fullName)}</strong></span>
        <button type="button" data-action="logout" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-[#ff6161] cursor-pointer">
          Logout
        </button>
      </div>
    `
    : `
      <div class="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2">
        <a href="/login.html" class="text-center px-3 py-2 rounded-lg text-sm font-semibold bg-[#2874f0] text-white">Login</a>
        <a href="/register.html" class="text-center px-3 py-2 rounded-lg text-sm font-semibold border border-slate-300 text-[#212121]">Sign Up</a>
      </div>
    `;

  header.className = 'no-print sticky top-0 z-40 bg-white border-b border-[#e4e7ed] shadow-[0_1px_4px_rgba(0,0,0,0.06)]';
  header.innerHTML = `
    <div class="max-w-[1280px] mx-auto px-3 sm:px-6">
      <div class="flex items-center justify-between gap-3 sm:gap-6 h-16">
        <a href="/index.html" class="flex flex-col leading-none flex-shrink-0">
          <span class="text-xl sm:text-[22px] font-extrabold italic tracking-tight text-[#2874f0]">ShopNow</span>
          <span class="text-[11px] italic font-semibold text-[#9e9e9e] flex items-center gap-0.5 mt-0.5">
            Explore <span class="text-[#ffc200] font-bold">Plus</span>
            <svg class="w-2.5 h-2.5 text-[#ffc200]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M10 1l2.4 5.6L18 9l-5.6 2.4L10 17l-2.4-5.6L2 9l5.6-2.4L10 1z"/>
            </svg>
          </span>
        </a>

        <div class="hidden md:block relative flex-1 max-w-2xl" id="desktop-search-wrapper">
          <form id="global-search-form" class="flex items-center bg-[#f0f5ff] focus-within:bg-white focus-within:ring-1 focus-within:ring-[#2874f0] rounded-lg h-10 px-3 transition-colors" role="search">
            <button type="submit" class="text-[#717478] hover:text-[#2874f0] pr-2.5 cursor-pointer" aria-label="Search">
              <svg class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
              </svg>
            </button>
            <input
              id="global-search-input"
              type="search"
              autocomplete="off"
              value="${initialQuery}"
              placeholder="Search for Products, Brands and More"
              aria-label="Search for Products, Brands and More"
              class="w-full bg-transparent text-sm text-[#212121] placeholder-[#717478] focus:outline-none"
            />
          </form>
          <div id="search-autocomplete-dropdown" class="hidden absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-[#e4e7ed] shadow-xl overflow-hidden z-50"></div>
        </div>

        <div class="hidden md:flex items-center gap-3 lg:gap-5">
          ${authSectionDesktop}

          <a href="/cart.html" class="relative inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            activePage === 'cart' ? 'text-[#2874f0] bg-[#f0f5ff] font-semibold' : 'text-[#212121] hover:text-[#2874f0] hover:bg-slate-50'
          }" aria-label="Shopping Cart">
            <span class="relative inline-flex">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
              </svg>
              <span data-cart-badge class="tabular-nums absolute -top-2 -right-2 inline-flex items-center justify-center min-w-4.5 h-4.5 px-1 rounded-full text-[10px] font-bold bg-[#ff6161] text-white">${cartCount}</span>
            </span>
            <span>Cart</span>
          </a>

          ${buildNavLink('/orders.html', 'My Orders', activePage, 'orders')}
        </div>

        <div class="flex md:hidden items-center gap-2">
          <a href="/cart.html" class="relative inline-flex items-center p-2 rounded-lg text-[#212121] hover:bg-slate-100" aria-label="Shopping Cart">
            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
            </svg>
            <span data-cart-badge class="tabular-nums absolute top-0.5 right-0.5 inline-flex items-center justify-center min-w-4.5 h-4.5 px-1 rounded-full text-[10px] font-bold bg-[#ff6161] text-white">${cartCount}</span>
          </a>
          <button type="button" id="mobile-menu-btn" class="p-2 rounded-lg text-[#212121] hover:bg-slate-100" aria-expanded="false" aria-controls="mobile-menu" aria-label="Toggle menu">
            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
        </div>
      </div>

      <form id="mobile-search-form" class="md:hidden pb-3" role="search">
        <div class="flex items-center bg-[#f0f5ff] rounded-lg h-10 px-3">
          <button type="submit" class="text-[#717478] pr-2" aria-label="Search">
            <svg class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd"/>
            </svg>
          </button>
          <input
            id="mobile-search-input"
            type="search"
            value="${initialQuery}"
            placeholder="Search for Products, Brands and More"
            aria-label="Search for products"
            class="w-full bg-transparent text-sm text-[#212121] placeholder-[#717478] focus:outline-none"
          />
        </div>
      </form>

      <div id="mobile-menu" class="hidden md:hidden pb-4 space-y-2 border-t border-slate-100 pt-3">
        <div class="flex flex-col gap-1">
          ${buildNavLink('/index.html', 'Home & Catalog', activePage, 'home')}
          ${buildNavLink('/orders.html', 'My Orders', activePage, 'orders')}
          ${buildNavLink('/cart.html', 'Shopping Cart', activePage, 'cart')}
        </div>
        ${authSectionMobile}
      </div>
    </div>
  `;

  const menuBtn = header.querySelector('#mobile-menu-btn');
  const mobileMenu = header.querySelector('#mobile-menu');
  menuBtn?.addEventListener('click', () => {
    const isHidden = mobileMenu.classList.toggle('hidden');
    menuBtn.setAttribute('aria-expanded', String(!isHidden));
  });

  const autocompleteBox = header.querySelector('#search-autocomplete-dropdown');
  const desktopSearchWrapper = header.querySelector('#desktop-search-wrapper');
  let cachedSearchCatalog = null;
  let cachedSearchCategories = null;
  let autocompleteTimer = null;

  const ensureSearchCatalog = async () => {
    if (cachedSearchCatalog && cachedSearchCategories) {
      return { products: cachedSearchCatalog, categories: cachedSearchCategories };
    }
    try {
      const [products, categories] = await Promise.all([getProducts(), getCategories()]);
      cachedSearchCatalog = products;
      cachedSearchCategories = categories;
    } catch {
      cachedSearchCatalog = [];
      cachedSearchCategories = [];
    }
    return { products: cachedSearchCatalog, categories: cachedSearchCategories };
  };

  const renderAutocomplete = async (rawQuery) => {
    if (!autocompleteBox) return;
    const query = String(rawQuery || '').trim().toLowerCase();
    if (query.length < 2) {
      autocompleteBox.classList.add('hidden');
      autocompleteBox.innerHTML = '';
      return;
    }

    const { products, categories } = await ensureSearchCatalog();
    const matchingCategories = categories
      .filter((cat) => formatCategoryLabel(cat).toLowerCase().includes(query) || cat.includes(query))
      .slice(0, 3);

    const matchingProducts = [];
    for (const p of products) {
      const haystack = p._searchText || `${p.title} ${p.category} ${p.brand || ''}`.toLowerCase();
      if (haystack.includes(query)) {
        matchingProducts.push(p);
        if (matchingProducts.length >= 5) break;
      }
    }

    if (matchingCategories.length === 0 && matchingProducts.length === 0) {
      autocompleteBox.classList.add('hidden');
      autocompleteBox.innerHTML = '';
      return;
    }

    autocompleteBox.classList.remove('hidden');
    autocompleteBox.innerHTML = `
      <div class="divide-y divide-slate-100">
        ${
          matchingCategories.length > 0
            ? `
          <div class="p-2 bg-[#f0f5ff]/50 flex flex-wrap gap-1.5">
            ${matchingCategories
              .map(
                (cat) => `
              <a href="/index.html?category=${encodeURIComponent(cat)}" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-[#2874f0] hover:border-[#2874f0] transition-colors">
                <span>in ${escapeHtml(formatCategoryLabel(cat))}</span>
              </a>
            `,
              )
              .join('')}
          </div>
        `
            : ''
        }
        <div>
          ${matchingProducts
            .map(
              (item) => `
            <a href="/product.html?id=${encodeURIComponent(item.id)}" class="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#f0f5ff]/60 transition-colors">
              <div class="flex items-center gap-3 min-w-0">
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="w-9 h-9 rounded object-contain bg-white border border-slate-100 p-0.5 flex-shrink-0" />
                <div class="min-w-0">
                  <p class="text-xs font-medium text-[#212121] truncate">${escapeHtml(item.title)}</p>
                  <p class="text-[11px] text-[#2874f0] font-medium">${escapeHtml(formatCategoryLabel(item.category))}</p>
                </div>
              </div>
              <span class="tabular-nums text-xs font-bold text-[#212121] flex-shrink-0">${formatCurrency(item.price)}</span>
            </a>
          `,
            )
            .join('')}
        </div>
      </div>
    `;
  };

  const handleSearchTrigger = (query, isSubmit) => {
    const isCatalogPage =
      window.location.pathname === '/' || window.location.pathname.endsWith('/index.html');
    if (isCatalogPage) {
      window.dispatchEvent(new CustomEvent('shopnow:global-search', { detail: { query } }));
      if (isSubmit) {
        autocompleteBox?.classList.add('hidden');
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (isSubmit) {
      const trimmed = query.trim();
      window.location.href = trimmed ? `/index.html?q=${encodeURIComponent(trimmed)}` : '/index.html';
    }
  };

  ['global-search-form', 'mobile-search-form'].forEach((formId) => {
    const form = header.querySelector(`#${formId}`);
    const input = form?.querySelector('input[type="search"]');
    input?.addEventListener('input', (event) => {
      const val = event.target.value;
      const other = header.querySelector(
        formId === 'global-search-form' ? '#mobile-search-input' : '#global-search-input',
      );
      if (other && other.value !== val) other.value = val;
      if (formId === 'global-search-form') {
        window.clearTimeout(autocompleteTimer);
        autocompleteTimer = window.setTimeout(() => renderAutocomplete(val), 140);
      }
      handleSearchTrigger(val, false);
    });
    input?.addEventListener('focus', () => {
      if (formId === 'global-search-form' && input.value.trim().length >= 2) {
        renderAutocomplete(input.value);
      } else {
        ensureSearchCatalog();
      }
    });
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      handleSearchTrigger(input?.value || '', true);
    });
  });

  document.addEventListener('click', (event) => {
    if (desktopSearchWrapper && !desktopSearchWrapper.contains(event.target)) {
      autocompleteBox?.classList.add('hidden');
    }
  });

  header.querySelectorAll('[data-action="logout"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      logoutUser();
      showToast('You have been logged out.', 'info');
      const currentPath = window.location.pathname;
      if (PROTECTED_PATHS.some((p) => currentPath.endsWith(p))) {
        window.location.href = '/index.html';
      }
    });
  });
}

function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  footer.className = 'no-print mt-auto bg-[#172337] text-white';
  footer.innerHTML = `
    <div class="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-8 pb-8 border-b border-white/15 text-xs">
        <div class="space-y-2.5">
          <h3 class="text-[#878787] font-semibold uppercase tracking-wider">About</h3>
          <ul class="space-y-1.5 text-white/90">
            <li><a href="/index.html" class="hover:underline">ShopNow Storefront</a></li>
            <li><a href="/index.html#catalog-section" class="hover:underline">All Collections</a></li>
            <li><a href="/orders.html" class="hover:underline">My Orders</a></li>
          </ul>
        </div>

        <div class="space-y-2.5">
          <h3 class="text-[#878787] font-semibold uppercase tracking-wider">Help</h3>
          <ul class="space-y-1.5 text-white/90">
            <li><a href="/cart.html" class="hover:underline">Payments &amp; Cart</a></li>
            <li><a href="/checkout.html" class="hover:underline">Shipping &amp; Delivery</a></li>
            <li><a href="/receipt.html" class="hover:underline">Order Receipts</a></li>
          </ul>
        </div>

        <div class="space-y-2.5">
          <h3 class="text-[#878787] font-semibold uppercase tracking-wider">Consumer Policy</h3>
          <ul class="space-y-1.5 text-white/90">
            <li><a href="/login.html" class="hover:underline">Login</a></li>
            <li><a href="/register.html" class="hover:underline">Create Account</a></li>
            <li><a href="/orders.html" class="hover:underline">Return &amp; Order History</a></li>
          </ul>
        </div>

        <div class="space-y-2.5 border-l border-white/10 pl-0 md:pl-6 col-span-2 md:col-span-1">
          <h3 class="text-[#878787] font-semibold uppercase tracking-wider">ShopNow Plus</h3>
          <p class="text-white/75 leading-relaxed">
            Multi-Page E-Commerce Application built with Vite, Tailwind CSS, FakeStore API, DummyJSON Collections, Local Storage &amp; Session Storage.
          </p>
        </div>
      </div>

      <div class="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/80">
        <div class="flex flex-wrap items-center gap-6">
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-[#ffc200]"></span>
            Free Delivery on $100+
          </span>
          <span>ShopNow Assured</span>
        </div>
        <p class="text-white/60">&copy; ${new Date().getFullYear()} ShopNow.com</p>
      </div>
    </div>
  `;
}

function updateCartBadges() {
  const count = getCartCount();
  document.querySelectorAll('[data-cart-badge]').forEach((badge) => {
    badge.textContent = String(count);
  });
}

/**
 * Initialize the shared navbar and footer and subscribe to state updates.
 * @param {{ activePage?: string }} [options]
 */
export function initLayout({ activePage = '' } = {}) {
  renderHeader(activePage);
  renderFooter();

  window.addEventListener('shopnow:cart-change', updateCartBadges);
  window.addEventListener('shopnow:auth-change', () => {
    renderHeader(activePage);
    updateCartBadges();
  });
}
