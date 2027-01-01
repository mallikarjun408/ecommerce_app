const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');
const mongoose = require('mongoose');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { Product, Order, CustomerAddress } = require('../dist/models');
const { controllers, middleware, routers } = require('../dist/container');
const { requireCustomer } = middleware;
const { create: createOrder } = controllers.customerOrders;
const customerRoutes = routers.customer;
const { updateStatus: updateOrderStatus } = controllers.orders;
const { errorHandler } = require('../dist/middleware/error.middleware');

const uri = process.env.TEST_MONGO_URI;

test('customer orders authenticate, reserve stock atomically, retry safely and restore cancellations', { skip: !uri }, async () => {
  process.env.FIREBASE_PROJECT_ID = 'customer-test-project';
  const firebase = initializeApp({ projectId: 'customer-test-project' }, 'customer-auth');
  const auth = getAuth(firebase);
  auth.verifyIdToken = async token => {
    if (token === 'expired') throw Object.assign(new Error('expired'), { code: 'auth/id-token-expired' });
    if (token === 'other') return { uid: 'other', firebase: { sign_in_provider: 'password' } };
    if (token === 'phone') return { uid: 'phone-user', phone_number: '+15551234567', firebase: { sign_in_provider: 'phone' } };
    if (token === 'google') return { uid: 'google-user', email: 'buyer@example.test', email_verified: true, firebase: { sign_in_provider: 'google.com' } };
    throw Object.assign(new Error('invalid'), { code: 'auth/argument-error' });
  };
  await mongoose.connect(uri, { dbName: 'customer_order_tests' });
  await Promise.all([Product.init(), Order.init()]);
  const product = await Product.create({
    name: 'Carrots', slug: 'carrots', sku: 'CARROTS', description: 'Fresh', price: 4,
    unit: 'kg', minimumQuantity: 0.25, orderIncrement: 0.25,
    stock: { quantity: 1, trackInventory: true, allowBackorder: false },
  });
  const unavailable = await Product.create({
    name: 'Milk', slug: 'milk', sku: 'MILK', description: 'Fresh', price: 2,
    unit: 'l', minimumQuantity: 1, orderIncrement: 1,
    stock: { quantity: 0, trackInventory: true, allowBackorder: false },
  });
  const app = express();
  app.use(express.json());
  app.post('/orders', requireCustomer, createOrder);
  app.use('/customer', requireCustomer, customerRoutes);
  app.patch('/admin/orders/:id/status', updateOrderStatus);
  app.use(errorHandler);
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const address = { recipientName: 'Buyer', phone: '+15551234567', street: '1 Test St', city: 'Test', state: 'TS', postalCode: '12345', country: 'US' };
  const id = '11111111-1111-4111-8111-111111111111';
  const body = { submissionId: id, address, items: [{ productId: String(product._id), quantity: 0.5 }], total: 0.01 };
  const post = (payload, token = 'google') => fetch(`${base}/orders`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(payload),
  });
  const status = (orderId, value) => fetch(`${base}/admin/orders/${orderId}/status`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: value }),
  });
  const savedAddress = (token, value) => fetch(`${base}/customer/address`, {
    method: value === undefined ? 'GET' : 'PUT',
    headers: { ...(value === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(value === undefined ? {} : { body: JSON.stringify(value) }),
  });
  try {
    assert.equal((await savedAddress('')).status, 401);
    assert.equal((await savedAddress('other')).status, 403);
    assert.equal((await (await savedAddress('google')).json()).data, null);
    assert.equal((await savedAddress('google', { ...address, city: '  ' })).status, 400);
    assert.equal((await savedAddress('google', { ...address, street: 'x'.repeat(121) })).status, 400);
    assert.equal((await CustomerAddress.countDocuments()), 0);
    const stored = await savedAddress('google', { ...address, city: '  Test  ' });
    assert.equal(stored.status, 200);
    assert.equal(stored.headers.get('cache-control'), 'no-store');
    assert.deepEqual((await stored.json()).data, address);
    assert.deepEqual((await (await savedAddress('google')).json()).data, address);
    assert.equal((await (await savedAddress('phone')).json()).data, null);
    const replacement = { ...address, city: 'New City' };
    assert.equal((await savedAddress('google', replacement)).status, 200);
    assert.deepEqual((await (await savedAddress('google')).json()).data, replacement);
    assert.equal((await CustomerAddress.countDocuments()), 1);
    assert.equal((await savedAddress('phone', address)).status, 200);
    assert.deepEqual((await (await savedAddress('google')).json()).data, replacement);
    assert.deepEqual((await (await savedAddress('phone')).json()).data, address);

    assert.equal((await post(body, '')).status, 401);
    assert.equal((await post(body, 'expired')).status, 401);
    assert.equal((await post(body, 'other')).status, 403);
    assert.equal((await post({ ...body, address: {} })).status, 400);
    assert.equal((await post({ ...body, items: [{ productId: String(product._id), quantity: 0.3 }] })).status, 409);

    const first = await post(body);
    assert.equal(first.status, 201);
    const confirmation = (await first.json()).data;
    assert.equal(confirmation.total, 2);
    assert.match(confirmation.orderNumber, /^ORD-[A-F0-9]{24}$/);
    assert.equal((await Product.findById(product._id)).stock.quantity, 0.5);
    const saved = await Order.findOne({ orderNumber: confirmation.orderNumber });
    assert.equal(saved.customerUid, 'google-user');
    assert.equal(saved.paymentMethod, 'none');
    assert.equal(saved.shippingAddress.recipientName, 'Buyer');
    assert.equal(saved.items[0].reservedQuantity, 0.5);
    assert.deepEqual((await (await post(body)).json()).data, confirmation);
    assert.equal((await Product.findById(product._id)).stock.quantity, 0.5);
    assert.equal((await post({ ...body, address: { ...address, city: 'Different' } })).status, 409);

    const invalid = { ...body, submissionId: '22222222-2222-4222-8222-222222222222', items: [
      { productId: String(product._id), quantity: 0.25 }, { productId: String(unavailable._id), quantity: 1 },
    ] };
    assert.equal((await post(invalid)).status, 409);
    assert.equal((await Product.findById(product._id)).stock.quantity, 0.5);

    const [one, two] = await Promise.all([
      post({ ...body, submissionId: '33333333-3333-4333-8333-333333333333' }, 'phone'),
      post({ ...body, submissionId: '44444444-4444-4444-8444-444444444444' }, 'phone'),
    ]);
    assert.deepEqual([one.status, two.status].sort(), [201, 409]);
    assert.equal((await Product.findById(product._id)).stock.quantity, 0);
    const phoneOrder = await Order.findOne({ customerUid: 'phone-user' });
    assert.equal((await status(phoneOrder._id, 'delivered')).status, 200);
    assert.equal((await status(phoneOrder._id, 'pending')).status, 409);
    assert.equal((await status(phoneOrder._id, 'cancelled')).status, 409);

    assert.equal((await status(saved._id, 'cancelled')).status, 200);
    assert.equal((await Product.findById(product._id)).stock.quantity, 0.5);
    assert.equal((await status(saved._id, 'cancelled')).status, 200);
    assert.equal((await Product.findById(product._id)).stock.quantity, 0.5);
    assert.equal((await status(saved._id, 'confirmed')).status, 409);

    const sameSubmission = { ...body, submissionId: '55555555-5555-4555-8555-555555555555', items: [{ productId: String(product._id), quantity: 0.25 }] };
    const [retryOne, retryTwo] = await Promise.all([post(sameSubmission), post(sameSubmission)]);
    assert.deepEqual([retryOne.status, retryTwo.status], [201, 201]);
    assert.deepEqual((await retryOne.json()).data, (await retryTwo.json()).data);
    assert.equal((await Product.findById(product._id)).stock.quantity, 0.25);

    const customerData = async (path, token) => (await (await fetch(`${base}/customer${path}`, { headers: { Authorization: `Bearer ${token}` } })).json());
    const history = await customerData('/orders', 'google');
    assert.equal(history.pagination.total, 2);
    assert.deepEqual(history.data.map(order => order.status), ['pending', 'cancelled']);
    assert.equal(history.data[0].submissionFingerprint, undefined);
    assert.equal(history.data[0].items[0].reservedQuantity, undefined);
    assert.equal((await customerData('/orders?page=abc&limit=-5', 'phone')).data.length, 1);
    const summary = (await customerData('/summary', 'google')).data;
    assert.deepEqual(summary.activeOrders.map(order => order.status), ['pending']);
    // The cancelled order does not count towards frequently ordered items.
    assert.deepEqual(summary.frequentItems, [{ productId: String(product._id), productName: 'Carrots', unit: 'kg', lastQuantity: 0.25, timesOrdered: 1 }]);
    assert.deepEqual((await customerData('/summary', 'phone')).data.activeOrders, []);
    assert.equal((await fetch(`${base}/customer/orders`)).status, 401);
  } finally {
    server.close();
    await once(server, 'close');
    await mongoose.disconnect();
    await deleteApp(firebase);
    delete process.env.FIREBASE_PROJECT_ID;
  }
});
