# ShopNow — Multi-Page E-Commerce Application

A multi-page e-commerce web application built with **HTML5**, **Tailwind CSS v4**, **ES6+ JavaScript**, **Vite**, **Fetch API**, **Local Storage**, and **Session Storage**. Styled with a Flipkart-inspired multi-page storefront layout (`#F1F3F6` canvas, `#2874F0` primary blue, `#FF9F00`/`#FB641B` action buttons, `#388E3C` deal/rating highlights, and `Inter` / `Roboto` typography).

## Pages & Features

- **Home & 20k Product Catalog (`index.html`)**:
  - Merges live product data from the [FakeStore API](https://fakestoreapi.com) and [DummyJSON API](https://dummyjson.com) (`/products?limit=0`) and deterministically expands the catalog in memory up to **20,000 products** across 8 departments (`PARENT_DEPARTMENTS`) and all sub-collections.
  - Sticky header with debounced (`140ms`) live search autocomplete dropdown for matching collections and products.
  - Department strip with hover/click mega-menu, expandable **View All Collections** drawer, promotional hero slider, **Top Deals & Best Sellers** strip with countdown timer, and collection spotlight rows.
  - Multi-facet filter sidebar (collections, brands with counts, price presets & custom min/max, minimum customer rating, free delivery on `$100+`), sort tabs (`Relevance`, `Popularity`, `Price -- Low to High`, `Price -- High to Low`), active filter chips, and numbered pagination (`24` products per page with direct page jump).
- **Product Details (`product.html?id=...`)**: Resolves FakeStore, DummyJSON (`id > 10000`), and expanded catalog items (`id > 100000`); displays product imagery, discount breakdown, star ratings and customer reviews, warranty/return details, estimated delivery date, quantity selector (`1`–`99`), **Add to Cart**, **Buy Now**, and related products.
- **Shopping Cart & Save for Later (`cart.html`)**: 3-step checkout progress bar (`My Cart` -> `Delivery & Payment` -> `Order Confirmation`), cart item quantity updates, item removal, cart clear confirmation, **Save for Later** / **Move to Cart** lists, free shipping threshold progress (`$100+`, otherwise `$7.99` shipping), `8%` tax, and itemized order total.
- **Checkout (`checkout.html`)**: Auth-protected checkout with real-time shipping/contact validation, payment method toggle (Credit/Debit Card with Luhn checksum and `MM/YY` expiry checks, or Cash on Delivery), and masked card summary.
- **Order Receipt (`receipt.html?orderId=...`)**: Printable order receipt (`@media print` styling) with itemized breakdown, shipping summary, payment method, and order ID (`SN-YYYYMMDD-XXXXXX`).
- **Order History (`orders.html`)**: Auth-protected past orders sorted newest-first, searchable by order ID or product title, with receipt links and one-click **Reorder**.
- **Authentication (`login.html`, `register.html`)**: Account registration and sign-in using SHA-256 salted password hashing (with deterministic JS fallback), redirect sanitization, logout, and automatic guest-to-user merging for both **Cart** and **Save for Later** items on login.

## Catalog & Storage Architecture

- **20,000-Item In-Memory Expansion (`src/js/api/fakeStore.js`)**:
  - Fetches base items from FakeStore and DummyJSON once per session and caches only the base API items in `sessionStorage` to stay well under browser storage quota limits.
  - `expandCatalog()` builds up to `TARGET_CATALOG_SIZE` (`20000`) items deterministically in memory (`memoryExpandedCatalog`) with variant modifiers, colors, subtle price/rating variation, and a precomputed `_searchText` field for fast filtering.
- **`localStorage`**:
  - `shopnow_users`: Registered user accounts and salted password hashes.
  - `shopnow_cart_<userId|guest>`: Persistent per-user or guest cart items.
  - `shopnow_saved_<userId|guest>`: Persistent per-user or guest Save for Later items.
  - `shopnow_orders`: Persisted customer orders.
- **`sessionStorage`**:
  - `shopnow_session`: Active authenticated user session.
  - `shopnow_last_order_id`: Most recently placed order ID.
  - `shopnow_products_cache_v3`: Cached merged base products (FakeStore + DummyJSON).
  - `shopnow_categories_cache_v3`: Cached derived collection category slugs.
- **Node / Restricted Fallback (`src/js/state/storage.js`)**: Falls back transparently to in-memory `Map` storage when `window` / Web Storage is unavailable (including unit tests).

## Project Structure

```text
├── index.html                    # Storefront catalog, departments, deals, filters & pagination
├── product.html                  # Product details & related items
├── cart.html                     # Shopping cart, Save for Later & price summary
├── checkout.html                 # Shipping & payment checkout flow
├── receipt.html                  # Printable order confirmation receipt
├── orders.html                   # Customer order history & reorder actions
├── login.html / register.html    # Authentication pages
├── src/
│   ├── styles/main.css           # Tailwind v4 entry, base typography & print rules
│   └── js/
│       ├── api/fakeStore.js      # FakeStore + DummyJSON normalization & 20k expansion
│       ├── state/                # Auth, cart/saved, filters, orders, storage & validation
│       ├── ui/                   # Navbar/search autocomplete, product cards, stepper, formatters & toasts
│       └── pages/                # Page-specific controllers
└── tests/
    └── state.test.js             # Node native test runner unit tests
```

## Getting Started

```bash
npm install
npm run dev
```

## Testing & Production Build

```bash
npm test          # Runs node --test tests/*.test.js (7 test suites)
npm run build     # Builds all 8 multi-page HTML entry points via Vite
npm run preview   # Previews the production build locally
```
