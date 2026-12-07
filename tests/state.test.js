import test from 'node:test';
import assert from 'node:assert/strict';

import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  sanitizeRedirect,
} from '../src/js/state/auth.js';
import {
  addToCart,
  calculateCartTotals,
  clearCart,
  getCartItems,
  getSavedItems,
  mergeGuestCartToUser,
  moveSavedToCart,
  removeFromCart,
  removeSavedItem,
  saveItemForLater,
  updateCartQuantity,
} from '../src/js/state/cart.js';
import {
  filterAndSortProducts,
  getAvailableBrands,
  getDepartmentCategories,
} from '../src/js/state/catalogFilters.js';
import {
  createOrder,
  getLastOrderId,
  getOrderById,
  getOrdersByUser,
} from '../src/js/state/orders.js';
import {
  isValidCardNumber,
  isValidExpiry,
  validateCheckoutData,
} from '../src/js/state/validation.js';
import { formatCategoryLabel, getPriceDiscountInfo } from '../src/js/ui/format.js';
import {
  DUMMYJSON_ID_OFFSET,
  EXPANDED_ID_OFFSET,
  expandCatalog,
  getCategories,
  getProductById,
  getProducts,
  normalizeDummyJsonProduct,
  TARGET_CATALOG_SIZE,
} from '../src/js/api/fakeStore.js';

const sampleProductA = {
  id: 1,
  title: 'Backpack',
  price: 45,
  image: 'https://example.com/a.jpg',
  category: "men's clothing",
};

const sampleProductB = {
  id: 2,
  title: 'Jacket',
  price: 70,
  image: 'https://example.com/b.jpg',
  category: "men's clothing",
};

test('auth: registration, duplicate email rejection, login, logout, and redirect sanitization', async () => {
  logoutUser();
  clearCart();

  const reg1 = await registerUser({
    fullName: 'Alice Smith',
    email: 'Alice@Example.com',
    password: 'password123',
  });
  assert.equal(reg1.ok, true);
  assert.equal(reg1.user.email, 'alice@example.com');
  assert.equal(getCurrentUser()?.email, 'alice@example.com');

  const duplicate = await registerUser({
    fullName: 'Alice Clone',
    email: 'alice@example.com',
    password: 'password123',
  });
  assert.equal(duplicate.ok, false);

  logoutUser();
  assert.equal(getCurrentUser(), null);

  const badLogin = await loginUser({ email: 'alice@example.com', password: 'wrong' });
  assert.equal(badLogin.ok, false);

  const goodLogin = await loginUser({ email: 'alice@example.com', password: 'password123' });
  assert.equal(goodLogin.ok, true);
  assert.equal(getCurrentUser()?.fullName, 'Alice Smith');

  assert.equal(sanitizeRedirect('/checkout.html'), '/checkout.html');
  assert.equal(sanitizeRedirect('//evil.com'), '/index.html');
  assert.equal(sanitizeRedirect('https://evil.com'), '/index.html');
});

test('cart: add, update quantity, pricing totals, free shipping threshold, and guest merge', async () => {
  logoutUser();
  clearCart();

  addToCart(sampleProductA, 1);
  let totals = calculateCartTotals();
  assert.equal(totals.itemCount, 1);
  assert.equal(totals.subtotal, 45);
  assert.equal(totals.shipping, 7.99);
  assert.equal(totals.tax, 3.6);
  assert.equal(totals.total, 56.59);
  assert.equal(totals.freeShippingRemaining, 55);

  addToCart(sampleProductB, 1);
  totals = calculateCartTotals();
  assert.equal(totals.subtotal, 115);
  assert.equal(totals.shipping, 0);
  assert.equal(totals.qualifiesForFreeShipping, true);

  updateCartQuantity(1, 2);
  assert.equal(getCartItems().find((i) => i.id === 1)?.quantity, 2);

  removeFromCart(2);
  assert.equal(getCartItems().length, 1);

  const reg = await registerUser({
    fullName: 'Bob Tester',
    email: 'bob@example.com',
    password: 'secret123',
  });
  assert.equal(reg.ok, true);
  mergeGuestCartToUser(reg.user.userId);
  assert.equal(getCartItems().length, 1);
  assert.equal(getCartItems()[0].quantity, 2);
});

test('validation: card Luhn, expiry check, and checkout validation', () => {
  assert.equal(isValidCardNumber('4242 4242 4242 4242'), true);
  assert.equal(isValidCardNumber('4242 4242 4242 4241'), false);

  const refDate = new Date('2026-12-06T12:00:00Z');
  assert.equal(isValidExpiry('12/26', refDate), true);
  assert.equal(isValidExpiry('11/26', refDate), false);
  assert.equal(isValidExpiry('13/28', refDate), false);

  const invalid = validateCheckoutData({
    fullName: 'A',
    email: 'bad',
    phone: '123',
    address: '12',
    city: '',
    state: '',
    postalCode: '12',
    country: '',
    paymentMethod: 'card',
    cardName: '',
    cardNumber: '1111',
    cardExpiry: '01/20',
    cardCvv: '1',
  }, refDate);
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.cardNumber);

  const validCod = validateCheckoutData({
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    phone: '+1 555 234 5678',
    address: '742 Evergreen Terrace',
    city: 'Springfield',
    state: 'CA',
    postalCode: '94107',
    country: 'United States',
    paymentMethod: 'cod',
  }, refDate);
  assert.equal(validCod.valid, true);
});

test('orders: create order, query by user, lookup by ID, and track last order ID', async () => {
  const login = await loginUser({ email: 'alice@example.com', password: 'password123' });
  assert.equal(login.ok, true);

  const items = [{ ...sampleProductA, quantity: 2 }];
  const pricing = calculateCartTotals(items);

  const order = createOrder({
    user: login.user,
    items,
    pricing,
    shippingAddress: {
      fullName: 'Alice Smith',
      email: 'alice@example.com',
      phone: '5551234567',
      address: '100 Main Street',
      city: 'Austin',
      state: 'TX',
      postalCode: '78701',
      country: 'United States',
    },
    payment: { method: 'card', label: 'Credit / Debit Card (•••• 4242)', last4: '4242' },
  });

  assert.match(order.orderId, /^SN-\d{8}-[A-Z0-9]{6}$/);
  assert.equal(getLastOrderId(), order.orderId);
  assert.equal(getOrderById(order.orderId)?.orderId, order.orderId);
  assert.equal(getOrdersByUser(login.user.userId).length, 1);
});

test('collections: format labels and normalize/merge FakeStore + DummyJSON APIs', async () => {
  assert.equal(formatCategoryLabel('home-decoration'), 'Home Decoration');
  assert.equal(formatCategoryLabel('mens-shirts'), "Men's Shirts");
  assert.equal(formatCategoryLabel('womens-dresses'), "Women's Dresses");
  assert.equal(formatCategoryLabel("men's clothing"), "Men's Clothing");

  const normalized = normalizeDummyJsonProduct({
    id: 42,
    title: 'Smart Watch',
    price: 199.99,
    description: 'Fitness watch',
    category: 'mens-watches',
    thumbnail: 'https://cdn.example.com/watch.png',
    rating: 4.7,
    reviews: [{ rating: 5 }, { rating: 4 }],
  });
  assert.equal(normalized.id, DUMMYJSON_ID_OFFSET + 42);
  assert.equal(normalized.image, 'https://cdn.example.com/watch.png');
  assert.equal(normalized.rating.count, 50);

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('fakestoreapi.com')) {
      return {
        ok: true,
        text: async () => JSON.stringify([sampleProductA]),
      };
    }
    return {
      ok: true,
      text: async () =>
        JSON.stringify({
          products: [
            {
              id: 7,
              title: 'Oak Dining Chair',
              price: 120,
              description: 'Solid oak chair',
              category: 'furniture',
              thumbnail: 'https://cdn.example.com/chair.png',
              rating: 4.5,
              stock: 10,
            },
          ],
        }),
    };
  };

  try {
    const rawProducts = await getProducts({ forceRefresh: true, targetCount: 0 });
    assert.equal(rawProducts.length, 2);

    const categories = await getCategories();
    assert.deepEqual(categories, ['furniture', "men's clothing"]);

    const dummyHit = await getProductById(DUMMYJSON_ID_OFFSET + 7);
    assert.equal(dummyHit?.title, 'Oak Dining Chair');

    const fullCatalog = await getProducts();
    assert.equal(fullCatalog.length, TARGET_CATALOG_SIZE);
    assert.equal(new Set(fullCatalog.map((item) => item.id)).size, TARGET_CATALOG_SIZE);

    const expandedHit = await getProductById(EXPANDED_ID_OFFSET + 15000);
    assert.equal(expandedHit?.id, EXPANDED_ID_OFFSET + 15000);
    assert.ok(expandedHit?._searchText.length > 0);

    const smallExpanded = expandCatalog([sampleProductA], 5);
    assert.equal(smallExpanded.length, 5);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('save for later: move items between cart and saved list and merge on login', async () => {
  logoutUser();
  clearCart();

  addToCart(sampleProductA, 2);
  addToCart(sampleProductB, 1);

  const afterSave = saveItemForLater(sampleProductA.id);
  assert.equal(afterSave.cart.length, 1);
  assert.equal(afterSave.saved.length, 1);
  assert.equal(getSavedItems()[0].id, sampleProductA.id);

  const afterMove = moveSavedToCart(sampleProductA.id);
  assert.equal(afterMove.saved.length, 0);
  assert.equal(afterMove.cart.length, 2);

  saveItemForLater(sampleProductB.id);
  assert.equal(getSavedItems().length, 1);

  const reg = await registerUser({
    fullName: 'Save Tester',
    email: 'saver@example.com',
    password: 'password123',
  });
  assert.equal(reg.ok, true);
  mergeGuestCartToUser(reg.user.userId);
  assert.equal(getSavedItems().length, 1);
  assert.equal(getCartItems().length, 1);

  removeSavedItem(sampleProductB.id);
  assert.equal(getSavedItems().length, 0);
});

test('catalogFilters: department categories, brands, and multi-facet filtering', () => {
  const sampleProducts = [
    { id: 1, title: 'Phone X', price: 450, category: 'smartphones', brand: 'Acme', rating: { rate: 4.6 } },
    { id: 2, title: 'Laptop Pro', price: 1200, category: 'laptops', brand: 'Acme', rating: { rate: 4.8 } },
    { id: 3, title: 'Cotton Tee', price: 20, category: 'mens-shirts', brand: 'WearCo', rating: { rate: 3.5 } },
    { id: 4, title: 'Oak Table', price: 180, category: 'furniture', brand: 'HomePlus', rating: { rate: 4.2 } },
  ];

  const techCats = getDepartmentCategories('tech', ['smartphones', 'laptops', 'furniture']);
  assert.deepEqual(techCats, ['smartphones', 'laptops']);

  const brands = getAvailableBrands(sampleProducts);
  assert.equal(brands[0].brand, 'Acme');
  assert.equal(brands[0].count, 2);

  const filtered = filterAndSortProducts(sampleProducts, {
    selectedCategories: ['smartphones', 'laptops'],
    minPrice: 100,
    maxPrice: 600,
    minRating: 4,
    selectedBrands: ['Acme'],
    freeShippingOnly: true,
    sortBy: 'price-asc',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 1);

  assert.equal(getPriceDiscountInfo(100, 2), null);
  const discount = getPriceDiscountInfo(80, 20);
  assert.equal(discount?.originalPrice, 100);
  assert.equal(discount?.discountRounded, 20);
});
