import { getCategories, getProducts } from '../api/fakeStore.js';
import { addToCart } from '../state/cart.js';
import {
  filterAndSortProducts,
  getAvailableBrands,
  getDepartmentCategories,
  PARENT_DEPARTMENTS,
  PRICE_RANGES,
} from '../state/catalogFilters.js';
import { initLayout } from '../ui/navbar.js';
import { escapeHtml, formatCategoryLabel } from '../ui/format.js';
import { flashAddedFeedback, renderProductCard, renderProductSkeletons } from '../ui/productCard.js';
import { showToast } from '../ui/toast.js';

initLayout({ activePage: 'home' });

const urlParams = new URLSearchParams(window.location.search);
const initialQuery = urlParams.get('q') || '';
const initialCategory = urlParams.get('category') || '';
const PAGE_SIZE = 24;

const state = {
  products: [],
  categories: [],
  brands: [],
  searchQuery: initialQuery,
  activeDepartment: initialCategory
    ? PARENT_DEPARTMENTS.find((d) => d.categories.includes(initialCategory))?.key || 'all'
    : 'all',
  selectedCategories: initialCategory ? [initialCategory] : [],
  priceRangeKey: 'all',
  customMinPrice: '',
  customMaxPrice: '',
  minRating: 0,
  selectedBrands: [],
  freeShippingOnly: false,
  sortBy: 'featured',
  slideIndex: 0,
  currentPage: 1,
  collectionsExpanded: false,
  openMegaMenuKey: null,
  mobileFiltersOpen: false,
  showAllBrands: false,
};

const elements = {
  deptNavWrapper: document.getElementById('department-nav-wrapper'),
  departmentStrip: document.getElementById('department-strip'),
  megaMenuPanel: document.getElementById('mega-menu-panel'),
  toggleCollectionsBtn: document.getElementById('toggle-collections-btn'),
  allCollectionsDrawer: document.getElementById('all-collections-drawer'),
  collectionsCountLabel: document.getElementById('collections-count-label'),
  heroSlider: document.getElementById('hero-slider'),
  dealsGrid: document.getElementById('deals-grid'),
  dealsTimer: document.getElementById('deals-timer'),
  dealsViewAllBtn: document.getElementById('deals-view-all-btn'),
  collectionSpotlights: document.getElementById('collection-spotlights'),
  filterSidebar: document.getElementById('filter-sidebar'),
  mobileFiltersToggle: document.getElementById('mobile-filters-toggle'),
  mobileFilterCount: document.getElementById('mobile-filter-count'),
  sortTabs: document.getElementById('sort-tabs'),
  activeFilterBar: document.getElementById('active-filter-bar'),
  resultsCount: document.getElementById('results-count'),
  productGrid: document.getElementById('product-grid'),
  paginationControls: document.getElementById('catalog-pagination'),
  statusBox: document.getElementById('catalog-status'),
};

const DEPT_ICONS = {
  all: `<svg class="w-6 h-6 text-[#2874f0]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>`,
  tech: `<svg class="w-6 h-6 text-[#2874f0]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>`,
  fashion: `<svg class="w-6 h-6 text-[#2874f0]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M16 4l4 3-2 4-2-1v10H8V10l-2 1-2-4 4-3 4 2 4-2z"/></svg>`,
  'footwear-bags': `<svg class="w-6 h-6 text-[#fb641b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 8h12l-1.2 11a2 2 0 01-1.99 1.78H9.19A2 2 0 017.2 19L6 8z"/><path stroke-linecap="round" stroke-linejoin="round" d="M9 8V6a3 3 0 016 0v2"/></svg>`,
  'home-kitchen': `<svg class="w-6 h-6 text-[#388e3c]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z"/></svg>`,
  beauty: `<svg class="w-6 h-6 text-[#ff9f00]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>`,
  'watches-jewelry': `<svg class="w-6 h-6 text-[#2874f0]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path stroke-linecap="round" d="M9 3h6M9 21h6M12 10v2l1.5 1"/></svg>`,
  'auto-sports': `<svg class="w-6 h-6 text-[#2874f0]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/></svg>`,
};

const SPOTLIGHT_GROUPS = [
  {
    deptKey: 'tech',
    title: 'Best of Electronics & Tech',
    subtitle: 'Smartphones, laptops, tablets, and accessories',
    categories: ['smartphones', 'laptops', 'tablets', 'electronics', 'mobile-accessories'],
  },
  {
    deptKey: 'home-kitchen',
    title: 'Home, Furniture & Kitchen Essentials',
    subtitle: 'Upgrade your living space and daily essentials',
    categories: ['furniture', 'home-decoration', 'kitchen-accessories', 'groceries'],
  },
  {
    deptKey: 'fashion',
    title: 'Fashion, Footwear & Bags',
    subtitle: 'Trending apparel, shoes, and everyday carry',
    categories: ["men's clothing", "women's clothing", 'mens-shirts', 'womens-dresses', 'tops', 'mens-shoes', 'womens-shoes', 'womens-bags'],
  },
  {
    deptKey: 'watches-jewelry',
    title: 'Beauty, Watches & Jewelry',
    subtitle: 'Fragrances, skincare, sunglasses, and fine accessories',
    categories: ['beauty', 'fragrances', 'skin-care', 'mens-watches', 'womens-watches', 'sunglasses', 'jewelery', 'womens-jewellery'],
  },
];

const HERO_SLIDES = [
  {
    badge: 'BIG SAVING DAYS',
    title: 'Flagship Smartphones & Laptops',
    subtitle: 'Top-rated electronics, tablets, and mobile accessories with fast delivery.',
    cta: 'Shop Smartphones',
    category: 'smartphones',
    bgClass: 'bg-gradient-to-r from-[#2874f0] via-[#1c5ed6] to-[#172337]',
    textClass: 'text-white',
    subtitleClass: 'text-blue-100',
    badgeClass: 'bg-[#ffe500] text-[#212121]',
    ctaClass: 'bg-[#ff9f00] text-white hover:bg-[#f39700]',
  },
  {
    badge: 'HOME & FURNITURE',
    title: 'Modern Furniture & Home Decor',
    subtitle: 'Curated sofas, lighting, and kitchen essentials at everyday prices.',
    cta: 'Explore Furniture',
    category: 'furniture',
    bgClass: 'bg-gradient-to-r from-[#f0f5ff] via-white to-[#e6efff] border border-blue-200/70',
    textClass: 'text-[#212121]',
    subtitleClass: 'text-[#555]',
    badgeClass: 'bg-[#2874f0] text-white',
    ctaClass: 'bg-[#2874f0] text-white hover:bg-blue-700',
  },
  {
    badge: 'BEAUTY & LUXURY',
    title: 'Fragrances, Watches & Jewelry',
    subtitle: 'Complimentary shipping on orders over $100 with verified buyer reviews.',
    cta: 'Explore Fragrances',
    category: 'fragrances',
    bgClass: 'bg-gradient-to-r from-[#172337] via-[#1e3a6d] to-[#2874f0]',
    textClass: 'text-white',
    subtitleClass: 'text-blue-100',
    badgeClass: 'bg-[#ffe500] text-[#212121]',
    ctaClass: 'bg-[#fb641b] text-white hover:bg-[#e85a16]',
  },
  {
    badge: 'FASHION STORE',
    title: 'Apparel, Footwear & Handbags',
    subtitle: 'Fresh arrivals across men’s and women’s clothing, shoes, and bags.',
    cta: 'Browse Dresses',
    category: 'womens-dresses',
    bgClass: 'bg-gradient-to-r from-[#f0f5ff] via-white to-[#e6efff] border border-blue-200/70',
    textClass: 'text-[#212121]',
    subtitleClass: 'text-[#555]',
    badgeClass: 'bg-[#fb641b] text-white',
    ctaClass: 'bg-[#2874f0] text-white hover:bg-blue-700',
  },
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Relevance' },
  { value: 'rating-desc', label: 'Popularity' },
  { value: 'price-asc', label: 'Price -- Low to High' },
  { value: 'price-desc', label: 'Price -- High to Low' },
];

function getCategoryCount(category) {
  if (category === 'all') return state.products.length;
  return state.products.filter((item) => item.category === category).length;
}

function getEffectivePriceBounds() {
  if (state.customMinPrice !== '' || state.customMaxPrice !== '') {
    return {
      minPrice: state.customMinPrice === '' ? null : Number(state.customMinPrice),
      maxPrice: state.customMaxPrice === '' ? null : Number(state.customMaxPrice),
    };
  }
  const preset = PRICE_RANGES.find((r) => r.key === state.priceRangeKey) || PRICE_RANGES[0];
  return { minPrice: preset.min, maxPrice: preset.max };
}

function getActiveFilterCount() {
  let count = state.selectedCategories.length + state.selectedBrands.length;
  if (state.priceRangeKey !== 'all' || state.customMinPrice !== '' || state.customMaxPrice !== '') count += 1;
  if (state.minRating > 0) count += 1;
  if (state.freeShippingOnly) count += 1;
  if (state.searchQuery.trim()) count += 1;
  return count;
}

function selectSingleCategory(category, scroll = true) {
  state.selectedCategories = category && category !== 'all' ? [category] : [];
  state.activeDepartment =
    category && category !== 'all'
      ? PARENT_DEPARTMENTS.find((d) => d.categories.includes(category))?.key || 'all'
      : 'all';
  state.openMegaMenuKey = null;
  state.currentPage = 1;
  renderAllCatalogUI();
  if (scroll) {
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  }
}

function selectDepartment(deptKey, scroll = true) {
  state.activeDepartment = deptKey || 'all';
  state.selectedCategories =
    deptKey && deptKey !== 'all' ? getDepartmentCategories(deptKey, state.categories) : [];
  state.openMegaMenuKey = null;
  state.currentPage = 1;
  renderAllCatalogUI();
  if (scroll) {
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  }
}

function renderDepartmentStrip() {
  if (!elements.departmentStrip) return;
  if (elements.collectionsCountLabel) {
    elements.collectionsCountLabel.textContent = `${PARENT_DEPARTMENTS.length - 1} Departments · ${state.categories.length} Collections`;
  }

  elements.departmentStrip.innerHTML = PARENT_DEPARTMENTS.map((dept) => {
    const subCats = getDepartmentCategories(dept.key, state.categories);
    const count =
      dept.key === 'all'
        ? state.products.length
        : state.products.filter((p) => subCats.includes(p.category)).length;
    const isSelected = state.activeDepartment === dept.key;
    const hasSubmenu = dept.key !== 'all' && subCats.length > 0;

    return `
      <button
        type="button"
        data-dept-key="${escapeHtml(dept.key)}"
        aria-expanded="${state.openMegaMenuKey === dept.key ? 'true' : 'false'}"
        class="flex flex-col items-center justify-center min-w-[116px] sm:flex-1 px-3 py-2.5 rounded-xl transition-colors cursor-pointer group flex-shrink-0 ${
          isSelected || state.openMegaMenuKey === dept.key
            ? 'bg-[#f0f5ff] text-[#2874f0]'
            : 'hover:bg-slate-50 text-[#212121]'
        }"
      >
        <span class="w-11 h-11 rounded-full bg-[#f0f5ff] group-hover:scale-105 transition-transform flex items-center justify-center mb-1.5">
          ${DEPT_ICONS[dept.key] || DEPT_ICONS.all}
        </span>
        <span class="inline-flex items-center gap-1 text-xs font-semibold ${isSelected ? 'text-[#2874f0]' : 'text-[#212121]'} whitespace-nowrap">
          <span>${escapeHtml(dept.label)}</span>
          ${hasSubmenu ? `<svg class="w-3 h-3 text-[#878787]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd"/></svg>` : ''}
        </span>
        <span class="tabular-nums text-[10px] text-[#878787]">${count} items</span>
      </button>
    `;
  }).join('');
}

function renderMegaMenu() {
  if (!elements.megaMenuPanel) return;
  const key = state.openMegaMenuKey;
  if (!key || key === 'all') {
    elements.megaMenuPanel.classList.add('hidden');
    elements.megaMenuPanel.innerHTML = '';
    return;
  }

  const dept = PARENT_DEPARTMENTS.find((d) => d.key === key);
  const subCats = getDepartmentCategories(key, state.categories);
  if (!dept || subCats.length === 0) {
    elements.megaMenuPanel.classList.add('hidden');
    return;
  }

  elements.megaMenuPanel.classList.remove('hidden');
  elements.megaMenuPanel.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-slate-100">
      <div>
        <h3 class="text-sm font-bold text-[#212121]">${escapeHtml(dept.label)}</h3>
        <p class="text-xs text-[#878787]">Choose a collection or shop all items in ${escapeHtml(dept.label)}</p>
      </div>
      <button
        type="button"
        data-mega-dept="${escapeHtml(dept.key)}"
        class="self-start sm:self-center px-5 py-2 rounded-lg text-xs font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors cursor-pointer"
      >
        View All ${escapeHtml(dept.label)}
      </button>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
      ${subCats
        .map((cat) => {
          const active = state.selectedCategories.includes(cat);
          return `
            <button
              type="button"
              data-mega-cat="${escapeHtml(cat)}"
              class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2874f0] text-white border-[#2874f0]'
                  : 'bg-[#f0f5ff]/70 text-[#212121] border-slate-200/80 hover:border-[#2874f0] hover:text-[#2874f0]'
              }"
            >
              <span class="truncate">${escapeHtml(formatCategoryLabel(cat))}</span>
              <span class="tabular-nums text-[10px] opacity-80">${getCategoryCount(cat)}</span>
            </button>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderAllCollectionsDrawer() {
  if (!elements.allCollectionsDrawer) return;
  if (!state.collectionsExpanded) {
    elements.allCollectionsDrawer.classList.add('hidden');
    return;
  }

  elements.allCollectionsDrawer.classList.remove('hidden');
  const allOptions = ['all', ...state.categories];

  elements.allCollectionsDrawer.innerHTML = `
    <div class="pt-3 pb-2 border-t border-slate-100 flex flex-wrap gap-2">
      ${allOptions
        .map((category) => {
          const isSelected =
            category === 'all'
              ? state.selectedCategories.length === 0
              : state.selectedCategories.includes(category);
          const label = category === 'all' ? 'All Collections' : formatCategoryLabel(category);
          const count = getCategoryCount(category);
          return `
            <button
              type="button"
              data-drawer-category="${escapeHtml(category)}"
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#2874f0] text-white shadow-xs'
                  : 'bg-[#f0f5ff] text-[#212121] border border-slate-200 hover:border-[#2874f0] hover:text-[#2874f0]'
              }"
            >
              <span>${escapeHtml(label)}</span>
              <span class="tabular-nums px-1.5 py-0.5 rounded-full text-[10px] ${
                isSelected ? 'bg-white/20 text-white' : 'bg-white text-[#2874f0]'
              }">${count}</span>
            </button>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderFilterSidebar() {
  if (!elements.filterSidebar) return;
  const activeCount = getActiveFilterCount();

  if (state.mobileFiltersOpen) {
    elements.filterSidebar.classList.remove('hidden');
  } else {
    elements.filterSidebar.classList.add('hidden');
  }

  if (elements.mobileFilterCount) {
    elements.mobileFilterCount.textContent = String(activeCount);
    elements.mobileFilterCount.classList.toggle('hidden', activeCount === 0);
  }

  const visibleBrands = state.showAllBrands ? state.brands : state.brands.slice(0, 8);

  elements.filterSidebar.innerHTML = `
    <div class="px-5 py-4 border-b border-[#e4e7ed] flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h3 class="text-base font-bold text-[#212121]">Filters</h3>
        ${activeCount > 0 ? `<span class="tabular-nums px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2874f0] text-white">${activeCount}</span>` : ''}
      </div>
      ${activeCount > 0 ? `<button type="button" id="sidebar-clear-all" class="text-xs font-bold text-[#2874f0] hover:underline cursor-pointer uppercase">Clear All</button>` : ''}
    </div>

    <div class="p-5 space-y-5 text-sm">
      <div class="space-y-2.5">
        <h4 class="text-xs font-bold uppercase tracking-wider text-[#212121]">Price</h4>
        <div class="flex flex-wrap gap-1.5">
          ${PRICE_RANGES.map((range) => {
            const active =
              state.customMinPrice === '' &&
              state.customMaxPrice === '' &&
              state.priceRangeKey === range.key;
            return `
              <button
                type="button"
                data-price-range="${range.key}"
                class="px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2874f0] text-white border-[#2874f0]'
                    : 'bg-white text-[#212121] border-slate-200 hover:bg-[#f0f5ff]'
                }"
              >
                ${escapeHtml(range.label)}
              </button>
            `;
          }).join('')}
        </div>

        <div class="grid grid-cols-2 gap-2 pt-1">
          <input
            type="number"
            min="0"
            id="filter-min-price"
            value="${escapeHtml(state.customMinPrice)}"
            placeholder="Min $"
            aria-label="Minimum price"
            class="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-[#212121] focus:outline-none focus:border-[#2874f0]"
          />
          <input
            type="number"
            min="0"
            id="filter-max-price"
            value="${escapeHtml(state.customMaxPrice)}"
            placeholder="Max $"
            aria-label="Maximum price"
            class="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-[#212121] focus:outline-none focus:border-[#2874f0]"
          />
        </div>
      </div>

      <div class="pt-4 border-t border-slate-100 space-y-2.5">
        <h4 class="text-xs font-bold uppercase tracking-wider text-[#212121]">Customer Ratings</h4>
        <div class="space-y-1.5">
          ${[
            { val: 4, label: '4★ & above' },
            { val: 3, label: '3★ & above' },
            { val: 0, label: 'All Ratings' },
          ]
            .map(
              (r) => `
              <label class="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-[#212121] hover:text-[#2874f0]">
                <input
                  type="radio"
                  name="filter-rating"
                  value="${r.val}"
                  ${state.minRating === r.val ? 'checked' : ''}
                  class="text-[#2874f0] focus:ring-[#2874f0]"
                />
                <span>${r.label}</span>
              </label>
            `,
            )
            .join('')}
        </div>
      </div>

      <div class="pt-4 border-t border-slate-100 space-y-2.5">
        <h4 class="text-xs font-bold uppercase tracking-wider text-[#212121]">Categories (${state.categories.length})</h4>
        <div class="max-h-56 overflow-y-auto pr-1 space-y-1.5">
          ${state.categories
            .map((cat) => {
              const checked = state.selectedCategories.includes(cat);
              return `
                <label class="flex items-center justify-between gap-2 cursor-pointer text-xs text-[#212121] hover:text-[#2874f0]">
                  <span class="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      data-filter-category="${escapeHtml(cat)}"
                      ${checked ? 'checked' : ''}
                      class="rounded text-[#2874f0] focus:ring-[#2874f0]"
                    />
                    <span class="truncate">${escapeHtml(formatCategoryLabel(cat))}</span>
                  </span>
                  <span class="tabular-nums text-[10px] text-[#878787]">${getCategoryCount(cat)}</span>
                </label>
              `;
            })
            .join('')}
        </div>
      </div>

      ${
        state.brands.length > 0
          ? `
        <div class="pt-4 border-t border-slate-100 space-y-2.5">
          <h4 class="text-xs font-bold uppercase tracking-wider text-[#212121]">Brand</h4>
          <div class="max-h-48 overflow-y-auto pr-1 space-y-1.5">
            ${visibleBrands
              .map(({ brand, count }) => {
                const checked = state.selectedBrands.includes(brand);
                return `
                  <label class="flex items-center justify-between gap-2 cursor-pointer text-xs text-[#212121] hover:text-[#2874f0]">
                    <span class="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        data-filter-brand="${escapeHtml(brand)}"
                        ${checked ? 'checked' : ''}
                        class="rounded text-[#2874f0] focus:ring-[#2874f0]"
                      />
                      <span class="truncate">${escapeHtml(brand)}</span>
                    </span>
                    <span class="tabular-nums text-[10px] text-[#878787]">${count}</span>
                  </label>
                `;
              })
              .join('')}
          </div>
          ${
            state.brands.length > 8
              ? `<button type="button" id="toggle-brands-btn" class="text-xs font-semibold text-[#2874f0] hover:underline cursor-pointer">${state.showAllBrands ? 'Show less' : `${state.brands.length - 8} MORE`}</button>`
              : ''
          }
        </div>
      `
          : ''
      }

      <div class="pt-4 border-t border-slate-100">
        <label class="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-[#212121] hover:text-[#2874f0]">
          <input
            type="checkbox"
            id="filter-free-shipping"
            ${state.freeShippingOnly ? 'checked' : ''}
            class="rounded text-[#2874f0] focus:ring-[#2874f0]"
          />
          <span>Free Delivery ($100+)</span>
        </label>
      </div>
    </div>
  `;
}

function renderHeroSlider() {
  if (!elements.heroSlider) return;
  const slide = HERO_SLIDES[state.slideIndex];

  elements.heroSlider.innerHTML = `
    <div class="relative overflow-hidden ${slide.bgClass} ${slide.textClass} rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
      <div class="px-14 sm:px-20 py-10 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="space-y-3 max-w-xl">
          <span class="inline-block px-3 py-1 rounded text-[11px] font-bold tracking-wider uppercase ${slide.badgeClass}">
            ${escapeHtml(slide.badge)}
          </span>
          <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            ${escapeHtml(slide.title)}
          </h1>
          <p class="text-sm sm:text-base ${slide.subtitleClass}">
            ${escapeHtml(slide.subtitle)}
          </p>
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            data-slide-category="${escapeHtml(slide.category)}"
            class="px-7 py-3 rounded-lg text-sm font-bold shadow-sm transition-colors cursor-pointer uppercase tracking-wide ${slide.ctaClass}"
          >
            ${escapeHtml(slide.cta)}
          </button>
        </div>
      </div>

      <button
        type="button"
        id="hero-prev-btn"
        aria-label="Previous slide"
        class="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-9 h-14 rounded-lg bg-white/95 hover:bg-white text-[#212121] flex items-center justify-center shadow cursor-pointer"
      >
        <svg class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clip-rule="evenodd"/>
        </svg>
      </button>

      <button
        type="button"
        id="hero-next-btn"
        aria-label="Next slide"
        class="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-9 h-14 rounded-lg bg-white/95 hover:bg-white text-[#212121] flex items-center justify-center shadow cursor-pointer"
      >
        <svg class="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd"/>
        </svg>
      </button>

      <div class="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
        ${HERO_SLIDES.map(
          (_, idx) => `
          <button
            type="button"
            data-slide-dot="${idx}"
            aria-label="Go to slide ${idx + 1}"
            class="h-1.5 rounded-full transition-all cursor-pointer ${
              idx === state.slideIndex
                ? 'w-6 bg-[#2874f0] ring-1 ring-white'
                : 'w-2 bg-slate-300 hover:bg-slate-400'
            }"
          ></button>
        `,
        ).join('')}
      </div>
    </div>
  `;
}

function renderDealsStrip() {
  if (!elements.dealsGrid || state.products.length === 0) return;

  const topDeals = [...state.products]
    .sort((a, b) => (b.rating?.rate || 0) - (a.rating?.rate || 0))
    .slice(0, 4);

  elements.dealsGrid.innerHTML = topDeals.map(renderProductCard).join('');
}

function renderCollectionSpotlights() {
  if (!elements.collectionSpotlights || state.products.length === 0) return;

  const sectionsHtml = SPOTLIGHT_GROUPS.map((group) => {
    const groupItems = state.products.filter((item) => group.categories.includes(item.category));
    if (groupItems.length === 0) return '';

    const availableCats = group.categories.filter((cat) => state.categories.includes(cat));
    const previewItems = groupItems.slice(0, 4);

    return `
      <section class="bg-white rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] border border-[#e4e7ed] overflow-hidden">
        <div class="px-5 sm:px-6 py-4 border-b border-[#e4e7ed] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-[#212121]">${escapeHtml(group.title)}</h2>
            <p class="text-xs text-[#878787] mt-0.5">${escapeHtml(group.subtitle)}</p>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            ${availableCats
              .slice(0, 4)
              .map(
                (cat) => `
                <button
                  type="button"
                  data-spotlight-category="${escapeHtml(cat)}"
                  class="px-3 py-1 rounded-full text-xs font-semibold bg-[#f0f5ff] text-[#2874f0] hover:bg-[#2874f0] hover:text-white transition-colors cursor-pointer"
                >
                  ${escapeHtml(formatCategoryLabel(cat))}
                </button>
              `,
              )
              .join('')}
          </div>
        </div>

        <div class="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          ${previewItems.map(renderProductCard).join('')}
        </div>
      </section>
    `;
  }).join('');

  elements.collectionSpotlights.innerHTML = sectionsHtml;
}

function renderSortTabs() {
  if (!elements.sortTabs) return;

  elements.sortTabs.innerHTML = SORT_OPTIONS.map((opt) => {
    const active = state.sortBy === opt.value;
    return `
      <button
        type="button"
        data-sort="${opt.value}"
        class="px-3 py-2 text-xs sm:text-sm transition-colors cursor-pointer border-b-2 whitespace-nowrap ${
          active
            ? 'border-[#2874f0] text-[#2874f0] font-bold'
            : 'border-transparent text-[#212121] hover:text-[#2874f0] font-medium'
        }"
      >
        ${escapeHtml(opt.label)}
      </button>
    `;
  }).join('');
}

function renderActiveFilters() {
  if (!elements.activeFilterBar) return;
  const chips = [];

  state.selectedCategories.forEach((cat) => {
    chips.push(`
      <button type="button" data-remove-cat="${escapeHtml(cat)}" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f0f5ff] text-[#2874f0] text-xs font-semibold hover:bg-blue-100 cursor-pointer">
        <span>${escapeHtml(formatCategoryLabel(cat))}</span>
        <span aria-hidden="true">&times;</span>
      </button>
    `);
  });

  state.selectedBrands.forEach((brand) => {
    chips.push(`
      <button type="button" data-remove-brand="${escapeHtml(brand)}" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f0f5ff] text-[#2874f0] text-xs font-semibold hover:bg-blue-100 cursor-pointer">
        <span>Brand: ${escapeHtml(brand)}</span>
        <span aria-hidden="true">&times;</span>
      </button>
    `);
  });

  if (state.priceRangeKey !== 'all' || state.customMinPrice !== '' || state.customMaxPrice !== '') {
    const label =
      state.customMinPrice !== '' || state.customMaxPrice !== ''
        ? `Price: $${state.customMinPrice || 0} – ${state.customMaxPrice ? `$${state.customMaxPrice}` : 'Any'}`
        : PRICE_RANGES.find((r) => r.key === state.priceRangeKey)?.label || 'Price';
    chips.push(`
      <button type="button" data-clear-price class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f0f5ff] text-[#2874f0] text-xs font-semibold hover:bg-blue-100 cursor-pointer">
        <span>${escapeHtml(label)}</span>
        <span aria-hidden="true">&times;</span>
      </button>
    `);
  }

  if (state.minRating > 0) {
    chips.push(`
      <button type="button" data-clear-rating class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f0f5ff] text-[#2874f0] text-xs font-semibold hover:bg-blue-100 cursor-pointer">
        <span>${state.minRating}★ &amp; above</span>
        <span aria-hidden="true">&times;</span>
      </button>
    `);
  }

  if (state.freeShippingOnly) {
    chips.push(`
      <button type="button" data-clear-shipping class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f0f5ff] text-[#2874f0] text-xs font-semibold hover:bg-blue-100 cursor-pointer">
        <span>Free Delivery ($100+)</span>
        <span aria-hidden="true">&times;</span>
      </button>
    `);
  }

  if (state.searchQuery.trim()) {
    chips.push(`
      <button type="button" data-clear-search class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f0f5ff] text-[#2874f0] text-xs font-semibold hover:bg-blue-100 cursor-pointer">
        <span>Search: "${escapeHtml(state.searchQuery.trim())}"</span>
        <span aria-hidden="true">&times;</span>
      </button>
    `);
  }

  if (chips.length === 0) {
    elements.activeFilterBar.classList.add('hidden');
    elements.activeFilterBar.innerHTML = '';
    return;
  }

  elements.activeFilterBar.classList.remove('hidden');
  elements.activeFilterBar.innerHTML = `
    <div class="flex flex-wrap items-center gap-2">
      ${chips.join('')}
      <button type="button" id="inline-clear-filters" class="px-2.5 py-1 rounded-lg text-xs font-bold text-[#2874f0] hover:bg-[#f0f5ff] cursor-pointer">
        CLEAR ALL
      </button>
    </div>
  `;
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);

  const tokens = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      tokens.push('...');
    }
    tokens.push(sorted[i]);
  }
  return tokens;
}

function renderPagination(totalFiltered, safePage, totalPages) {
  if (!elements.paginationControls) return;
  if (totalFiltered === 0 || totalPages <= 1) {
    elements.paginationControls.classList.add('hidden');
    elements.paginationControls.innerHTML = '';
    return;
  }

  const pageTokens = buildPageNumbers(safePage, totalPages);
  elements.paginationControls.classList.remove('hidden');
  elements.paginationControls.innerHTML = `
    <div class="pt-6 mt-4 border-t border-[#e4e7ed] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm">
      <span class="tabular-nums text-[#878787] font-medium">
        Page <strong class="text-[#212121]">${safePage.toLocaleString()}</strong> of <strong class="text-[#212121]">${totalPages.toLocaleString()}</strong>
      </span>

      <div class="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          data-page="${safePage - 1}"
          ${safePage <= 1 ? 'disabled' : ''}
          class="px-3.5 py-1.5 rounded-lg font-bold text-[#2874f0] hover:bg-[#f0f5ff] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer uppercase text-xs"
        >
          Previous
        </button>

        ${pageTokens
          .map((token) =>
            token === '...'
              ? `<span class="px-2 text-[#878787]">...</span>`
              : `<button
                  type="button"
                  data-page="${token}"
                  class="tabular-nums min-w-8 h-8 px-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    token === safePage
                      ? 'bg-[#2874f0] text-white'
                      : 'text-[#212121] hover:bg-[#f0f5ff] hover:text-[#2874f0]'
                  }"
                >${token.toLocaleString()}</button>`,
          )
          .join('')}

        <button
          type="button"
          data-page="${safePage + 1}"
          ${safePage >= totalPages ? 'disabled' : ''}
          class="px-3.5 py-1.5 rounded-lg font-bold text-[#2874f0] hover:bg-[#f0f5ff] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer uppercase text-xs"
        >
          Next
        </button>
      </div>

      <form id="page-jump-form" class="flex items-center gap-1.5">
        <label for="page-jump-input" class="text-xs text-[#878787]">Go to</label>
        <input
          id="page-jump-input"
          type="number"
          min="1"
          max="${totalPages}"
          placeholder="${safePage}"
          class="tabular-nums w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs text-[#212121] focus:outline-none focus:border-[#2874f0]"
        />
        <button type="submit" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#f0f5ff] text-[#2874f0] hover:bg-blue-100 cursor-pointer">
          Go
        </button>
      </form>
    </div>
  `;
}

function renderProducts() {
  if (!elements.productGrid || !elements.resultsCount || !elements.statusBox) return;

  const { minPrice, maxPrice } = getEffectivePriceBounds();
  const filtered = filterAndSortProducts(state.products, {
    searchQuery: state.searchQuery,
    selectedCategories: state.selectedCategories,
    minPrice,
    maxPrice,
    minRating: state.minRating,
    selectedBrands: state.selectedBrands,
    freeShippingOnly: state.freeShippingOnly,
    sortBy: state.sortBy,
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.max(1, Math.min(state.currentPage, totalPages));
  state.currentPage = safePage;
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const visibleItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  elements.resultsCount.textContent =
    filtered.length > 0
      ? `Showing ${(startIdx + 1).toLocaleString()} – ${(startIdx + visibleItems.length).toLocaleString()} of ${filtered.length.toLocaleString()} products`
      : `Showing 0 of ${state.products.length.toLocaleString()} products`;

  renderActiveFilters();

  if (filtered.length === 0) {
    elements.productGrid.innerHTML = '';
    elements.paginationControls?.classList.add('hidden');
    elements.statusBox.classList.remove('hidden');
    elements.statusBox.innerHTML = `
      <div class="bg-[#f0f5ff]/40 rounded-2xl border border-[#e4e7ed] p-10 text-center max-w-md mx-auto">
        <p class="text-lg font-bold text-[#212121]">Sorry, no results found!</p>
        <p class="text-sm text-[#878787] mt-1">Try loosening your price, rating, brand, or category filters.</p>
        <button type="button" id="reset-filters-btn" class="mt-4 px-6 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors cursor-pointer">
          Reset All Filters
        </button>
      </div>
    `;
    document.getElementById('reset-filters-btn')?.addEventListener('click', resetFilters);
    return;
  }

  elements.statusBox.classList.add('hidden');
  elements.statusBox.innerHTML = '';
  elements.productGrid.innerHTML = visibleItems.map(renderProductCard).join('');
  renderPagination(filtered.length, safePage, totalPages);
}

function renderAllCatalogUI() {
  renderDepartmentStrip();
  renderMegaMenu();
  renderAllCollectionsDrawer();
  renderFilterSidebar();
  renderSortTabs();
  renderProducts();
}

function resetFilters() {
  state.searchQuery = '';
  state.activeDepartment = 'all';
  state.selectedCategories = [];
  state.priceRangeKey = 'all';
  state.customMinPrice = '';
  state.customMaxPrice = '';
  state.minRating = 0;
  state.selectedBrands = [];
  state.freeShippingOnly = false;
  state.sortBy = 'featured';
  state.currentPage = 1;

  const desktopSearch = document.getElementById('global-search-input');
  const mobileSearch = document.getElementById('mobile-search-input');
  if (desktopSearch) desktopSearch.value = '';
  if (mobileSearch) mobileSearch.value = '';

  renderAllCatalogUI();
}

function startDealsCountdown() {
  if (!elements.dealsTimer) return;
  const updateClock = () => {
    const now = new Date();
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);
    const diffSec = Math.max(0, Math.floor((endOfDay.getTime() - now.getTime()) / 1000));
    const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
    const secs = String(diffSec % 60).padStart(2, '0');
    elements.dealsTimer.textContent = `${hrs} : ${mins} : ${secs} Left`;
  };
  updateClock();
  window.setInterval(updateClock, 1000);
}

async function loadCatalog(forceRefresh = false) {
  if (!elements.productGrid || !elements.statusBox) return;

  elements.statusBox.classList.add('hidden');
  elements.productGrid.innerHTML = renderProductSkeletons(6);

  try {
    const [products, categories] = await Promise.all([
      getProducts({ forceRefresh }),
      getCategories({ forceRefresh }),
    ]);

    state.products = products;
    state.categories = categories;
    state.brands = getAvailableBrands(products);

    renderDealsStrip();
    renderCollectionSpotlights();
    renderAllCatalogUI();
  } catch (error) {
    elements.productGrid.innerHTML = '';
    elements.resultsCount.textContent = 'Unable to load catalog';
    elements.statusBox.classList.remove('hidden');
    elements.statusBox.innerHTML = `
      <div class="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-md mx-auto">
        <p class="text-base font-bold text-rose-700">Failed to load product collections</p>
        <p class="text-sm text-[#878787] mt-1">${escapeHtml(error.message || 'Please check your connection and retry.')}</p>
        <button type="button" id="retry-catalog-btn" class="mt-4 px-6 py-2.5 rounded-lg text-sm font-bold text-white bg-[#2874f0] hover:bg-blue-700 transition-colors cursor-pointer">
          Try Again
        </button>
      </div>
    `;
    document.getElementById('retry-catalog-btn')?.addEventListener('click', () => loadCatalog(true));
  }
}

elements.departmentStrip?.addEventListener('mouseover', (event) => {
  const button = event.target.closest('button[data-dept-key]');
  if (!button) return;
  const key = button.dataset.deptKey;
  if (key && key !== 'all' && state.openMegaMenuKey !== key) {
    state.openMegaMenuKey = key;
    renderDepartmentStrip();
    renderMegaMenu();
  } else if (key === 'all' && state.openMegaMenuKey) {
    state.openMegaMenuKey = null;
    renderDepartmentStrip();
    renderMegaMenu();
  }
});

elements.deptNavWrapper?.addEventListener('mouseleave', () => {
  if (state.openMegaMenuKey) {
    state.openMegaMenuKey = null;
    renderDepartmentStrip();
    renderMegaMenu();
  }
});

elements.departmentStrip?.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-dept-key]');
  if (!button) return;
  const key = button.dataset.deptKey || 'all';
  if (key === 'all') {
    selectDepartment('all', true);
    return;
  }

  if (state.openMegaMenuKey === key) {
    selectDepartment(key, true);
  } else {
    state.openMegaMenuKey = key;
    renderDepartmentStrip();
    renderMegaMenu();
  }
});

elements.megaMenuPanel?.addEventListener('click', (event) => {
  const deptBtn = event.target.closest('button[data-mega-dept]');
  if (deptBtn) {
    selectDepartment(deptBtn.dataset.megaDept || 'all', true);
    return;
  }

  const catBtn = event.target.closest('button[data-mega-cat]');
  if (catBtn) {
    selectSingleCategory(catBtn.dataset.megaCat || 'all', true);
  }
});

elements.toggleCollectionsBtn?.addEventListener('click', () => {
  state.collectionsExpanded = !state.collectionsExpanded;
  elements.toggleCollectionsBtn.textContent = state.collectionsExpanded
    ? 'Hide Collections'
    : 'View All Collections';
  renderAllCollectionsDrawer();
});

elements.allCollectionsDrawer?.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-drawer-category]');
  if (!button) return;
  selectSingleCategory(button.dataset.drawerCategory || 'all', true);
});

elements.mobileFiltersToggle?.addEventListener('click', () => {
  state.mobileFiltersOpen = !state.mobileFiltersOpen;
  renderFilterSidebar();
});

elements.filterSidebar?.addEventListener('click', (event) => {
  if (event.target.closest('#sidebar-clear-all')) {
    resetFilters();
    return;
  }

  const priceBtn = event.target.closest('button[data-price-range]');
  if (priceBtn) {
    state.priceRangeKey = priceBtn.dataset.priceRange || 'all';
    state.customMinPrice = '';
    state.customMaxPrice = '';
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
    return;
  }

  if (event.target.closest('#toggle-brands-btn')) {
    state.showAllBrands = !state.showAllBrands;
    renderFilterSidebar();
  }
});

elements.filterSidebar?.addEventListener('change', (event) => {
  const catCheckbox = event.target.closest('input[data-filter-category]');
  if (catCheckbox) {
    const cat = catCheckbox.dataset.filterCategory;
    if (catCheckbox.checked) {
      if (!state.selectedCategories.includes(cat)) state.selectedCategories.push(cat);
    } else {
      state.selectedCategories = state.selectedCategories.filter((c) => c !== cat);
    }
    state.activeDepartment = 'all';
    state.currentPage = 1;
    renderAllCatalogUI();
    return;
  }

  const brandCheckbox = event.target.closest('input[data-filter-brand]');
  if (brandCheckbox) {
    const brand = brandCheckbox.dataset.filterBrand;
    if (brandCheckbox.checked) {
      if (!state.selectedBrands.includes(brand)) state.selectedBrands.push(brand);
    } else {
      state.selectedBrands = state.selectedBrands.filter((b) => b !== brand);
    }
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
    return;
  }

  if (event.target.matches('input[name="filter-rating"]')) {
    state.minRating = Number(event.target.value) || 0;
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
    return;
  }

  if (event.target.id === 'filter-free-shipping') {
    state.freeShippingOnly = event.target.checked;
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
  }
});

elements.filterSidebar?.addEventListener('input', (event) => {
  if (event.target.id === 'filter-min-price') {
    state.customMinPrice = event.target.value;
    state.priceRangeKey = 'all';
    state.currentPage = 1;
    renderProducts();
    return;
  }
  if (event.target.id === 'filter-max-price') {
    state.customMaxPrice = event.target.value;
    state.priceRangeKey = 'all';
    state.currentPage = 1;
    renderProducts();
  }
});

elements.activeFilterBar?.addEventListener('click', (event) => {
  if (event.target.closest('#inline-clear-filters')) {
    resetFilters();
    return;
  }
  const remCat = event.target.closest('button[data-remove-cat]');
  if (remCat) {
    const cat = remCat.dataset.removeCat;
    state.selectedCategories = state.selectedCategories.filter((c) => c !== cat);
    state.currentPage = 1;
    renderAllCatalogUI();
    return;
  }
  const remBrand = event.target.closest('button[data-remove-brand]');
  if (remBrand) {
    const brand = remBrand.dataset.removeBrand;
    state.selectedBrands = state.selectedBrands.filter((b) => b !== brand);
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
    return;
  }
  if (event.target.closest('button[data-clear-price]')) {
    state.priceRangeKey = 'all';
    state.customMinPrice = '';
    state.customMaxPrice = '';
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
    return;
  }
  if (event.target.closest('button[data-clear-rating]')) {
    state.minRating = 0;
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
    return;
  }
  if (event.target.closest('button[data-clear-shipping]')) {
    state.freeShippingOnly = false;
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
    return;
  }
  if (event.target.closest('button[data-clear-search]')) {
    state.searchQuery = '';
    const desktopSearch = document.getElementById('global-search-input');
    const mobileSearch = document.getElementById('mobile-search-input');
    if (desktopSearch) desktopSearch.value = '';
    if (mobileSearch) mobileSearch.value = '';
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
  }
});

elements.heroSlider?.addEventListener('click', (event) => {
  if (event.target.closest('#hero-prev-btn')) {
    state.slideIndex = (state.slideIndex - 1 + HERO_SLIDES.length) % HERO_SLIDES.length;
    renderHeroSlider();
    return;
  }
  if (event.target.closest('#hero-next-btn')) {
    state.slideIndex = (state.slideIndex + 1) % HERO_SLIDES.length;
    renderHeroSlider();
    return;
  }
  const dot = event.target.closest('button[data-slide-dot]');
  if (dot) {
    state.slideIndex = Number(dot.dataset.slideDot) || 0;
    renderHeroSlider();
    return;
  }
  const cta = event.target.closest('button[data-slide-category]');
  if (cta) {
    selectSingleCategory(cta.dataset.slideCategory || 'all', true);
  }
});

elements.dealsViewAllBtn?.addEventListener('click', () => {
  state.selectedCategories = [];
  state.activeDepartment = 'all';
  state.sortBy = 'rating-desc';
  state.currentPage = 1;
  renderAllCatalogUI();
  document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
});

elements.sortTabs?.addEventListener('click', (event) => {
  const tab = event.target.closest('button[data-sort]');
  if (!tab) return;
  state.sortBy = tab.dataset.sort || 'featured';
  state.currentPage = 1;
  renderSortTabs();
  renderProducts();
});

elements.paginationControls?.addEventListener('click', (event) => {
  const pageBtn = event.target.closest('button[data-page]');
  if (!pageBtn || pageBtn.disabled) return;
  const targetPage = Number(pageBtn.dataset.page);
  if (!Number.isFinite(targetPage) || targetPage < 1) return;
  state.currentPage = targetPage;
  renderProducts();
  document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
});

elements.paginationControls?.addEventListener('submit', (event) => {
  if (!event.target.matches('#page-jump-form')) return;
  event.preventDefault();
  const jumpInput = document.getElementById('page-jump-input');
  const parsed = Number.parseInt(jumpInput?.value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return;
  state.currentPage = parsed;
  renderProducts();
  document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
});

const handleAddClick = (event) => {
  const spotlightBtn = event.target.closest('button[data-spotlight-category]');
  if (spotlightBtn) {
    selectSingleCategory(spotlightBtn.dataset.spotlightCategory || 'all', true);
    return;
  }

  const addButton = event.target.closest('button[data-add-to-cart]');
  if (!addButton) return;
  const productId = Number(addButton.dataset.addToCart);
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;

  addToCart(product, 1);
  flashAddedFeedback(addButton);
  showToast(`Added "${product.title.slice(0, 32)}${product.title.length > 32 ? '...' : ''}" to cart.`);
};

elements.productGrid?.addEventListener('click', handleAddClick);
elements.dealsGrid?.addEventListener('click', handleAddClick);
elements.collectionSpotlights?.addEventListener('click', handleAddClick);

let searchDebounceTimer = null;
window.addEventListener('shopnow:global-search', (event) => {
  window.clearTimeout(searchDebounceTimer);
  const query = event.detail?.query || '';
  searchDebounceTimer = window.setTimeout(() => {
    state.searchQuery = query;
    state.currentPage = 1;
    renderFilterSidebar();
    renderProducts();
  }, 120);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.openMegaMenuKey) {
    state.openMegaMenuKey = null;
    renderDepartmentStrip();
    renderMegaMenu();
  }
});

renderHeroSlider();
startDealsCountdown();
window.setInterval(() => {
  state.slideIndex = (state.slideIndex + 1) % HERO_SLIDES.length;
  renderHeroSlider();
}, 6000);

loadCatalog();
