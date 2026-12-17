const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const baseUrl = process.env.SMOKE_API_URL || 'http://127.0.0.1:5000/api';
const mongoUri = process.env.SMOKE_MONGODB_URI || 'mongodb://127.0.0.1:27017/mern_ecommerce_integration_test';
const productInput = {
  name: 'Integration Travel Bottle',
  description: 'Durable insulated bottle for travel.',
  price: 24.5,
  category: 'Travel',
  stock: 10,
  image: 'https://example.com/integration-bottle.jpg',
  featured: true
};

async function request(path, { method = 'GET', body, token, expected = 200 } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  assert.equal(response.status, expected, `${method} ${path}: expected ${expected}, got ${response.status}`);
  return response.status === 204 ? undefined : response.json();
}

async function run() {
  const database = new URL(mongoUri).pathname.slice(1);
  assert.ok(database.endsWith('_integration_test'), 'Refusing to run against a database not suffixed _integration_test');
  await mongoose.connect(mongoUri);
  try {
    const initialProducts = await request('/products');
    assert.equal(initialProducts.products.length, 0, 'Integration database must start empty; no seed catalog is used');

    await request('/health');
    const registered = await request('/auth/register', {
      method: 'POST', expected: 201,
      body: { name: 'Integration Admin', email: 'integ-customer@example.test', password: 'secure-test-pass' }
    });
    const secondary = await request('/auth/register', {
      method: 'POST', expected: 201,
      body: { name: 'Integration Customer', email: 'integ-secondary@example.test', password: 'secure-test-pass' }
    });
    await request('/auth/login', {
      method: 'POST',
      body: { email: 'integ-secondary@example.test', password: 'secure-test-pass' }
    });
    await request('/auth/profile', { token: registered.token });
    await request('/cart', { token: registered.token });
    await request('/orders', { token: secondary.token, expected: 403 });

    const promotion = await mongoose.connection.collection('users').updateOne(
      { email: 'integ-customer@example.test' },
      { $set: { role: 'admin' } }
    );
    assert.equal(promotion.matchedCount, 1, 'Promote only the API-registered test account');
    const adminSession = await request('/auth/login', {
      method: 'POST',
      body: { email: 'integ-customer@example.test', password: 'secure-test-pass' }
    });
    const adminToken = adminSession.token;

    const createdProduct = (await request('/products', {
      method: 'POST', token: adminToken, expected: 201, body: productInput
    })).product;
    const updatedProduct = (await request(`/products/${createdProduct._id}`, {
      method: 'PUT', token: adminToken,
      body: { ...productInput, name: 'Updated Integration Bottle', price: 25 }
    })).product;
    assert.equal(updatedProduct.name, 'Updated Integration Bottle');
    await request(`/products/${createdProduct._id}`);
    const filtered = await request('/products?search=updated&category=Travel&sort=price-asc');
    assert.equal(filtered.products.length, 1, 'Search, category filter, and sort return the live product');
    await request('/products?category=Home');

    await request('/cart', {
      method: 'POST', token: registered.token, body: { productId: createdProduct._id }
    });
    const updatedCart = await request(`/cart/${createdProduct._id}`, {
      method: 'PUT', token: registered.token, body: { quantity: 2 }
    });
    assert.equal(updatedCart.cart[0].quantity, 2);
    await request(`/cart/${createdProduct._id}`, {
      method: 'PUT', token: registered.token, body: { quantity: 11 }, expected: 400
    });
    await request(`/cart/${createdProduct._id}`, { method: 'DELETE', token: registered.token });
    await request('/cart', {
      method: 'POST', token: registered.token, body: { productId: createdProduct._id, quantity: 2 }
    });

    const placed = (await request('/orders', {
      method: 'POST', token: registered.token,
      body: { name: 'Integration Admin', address: '10 Test Street', city: 'Test City', postalCode: '12345', country: 'US' },
      expected: 201
    })).order;
    assert.equal(placed.total, 50);
    await request(`/orders/${placed._id}`, { token: registered.token });
    await request('/orders/my-orders', { token: registered.token });

    const stats = (await request('/admin/stats', { token: adminToken })).stats;
    assert.equal(stats.products, 1);
    assert.equal(stats.users, 2);
    assert.equal(stats.orders, 1);
    assert.equal(stats.sales, 50);
    const userList = await request('/admin/users', { token: adminToken });
    const secondaryUser = userList.users.find(user => user.email === 'integ-secondary@example.test');
    assert.ok(secondaryUser);
    const secondaryId = secondaryUser._id || secondaryUser.id;
    await request(`/admin/users/${secondaryId}`, {
      method: 'PUT', token: adminToken, body: { role: 'admin' }
    });
    await request(`/admin/users/${secondaryId}`, {
      method: 'PUT', token: adminToken, body: { role: 'customer' }
    });

    const adminOrders = await request('/orders', { token: adminToken });
    assert.equal(adminOrders.orders.length, 1);
    await request(`/orders/${placed._id}/status`, {
      method: 'PUT', token: adminToken, body: { status: 'shipped' }
    });
    const history = await request('/orders/my-orders', { token: registered.token });
    assert.equal(history.orders[0].status, 'shipped', 'Customer order history reflects admin status updates');

    await request(`/admin/users/${secondaryId}`, { method: 'DELETE', token: adminToken, expected: 204 });
    await request(`/products/${createdProduct._id}`, { method: 'DELETE', token: adminToken, expected: 204 });
    await request(`/products/${createdProduct._id}`, { expected: 404 });
    console.log('Integration smoke passed: auth, profile, catalog search/filter/sort, product CRUD, cart lifecycle, checkout, order history/status, admin users/orders/products/statistics.');
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
