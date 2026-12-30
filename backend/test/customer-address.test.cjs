const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { CustomerAddress } = require('../dist/config/schemas');
const { requireCustomer } = require('../dist/middleware/customer-auth.middleware');
const { errorHandler } = require('../dist/middleware/error.middleware');
const customerRoutes = require('../dist/routes/customer.routes').default;

test('customers can save and retrieve only their own validated address', async () => {
  process.env.FIREBASE_PROJECT_ID = 'customer-address-test';
  const firebase = initializeApp({ projectId: 'customer-address-test' }, 'customer-auth');
  getAuth(firebase).verifyIdToken = async token => ({
    uid: token, email: `${token}@example.test`, email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
  });
  const entries = new Map();
  const originalFind = CustomerAddress.findById;
  const originalUpdate = CustomerAddress.findByIdAndUpdate;
  CustomerAddress.findById = uid => ({ lean: async () => entries.has(uid) ? { address: entries.get(uid) } : null });
  CustomerAddress.findByIdAndUpdate = async (uid, update) => { entries.set(uid, update.$set.address); };

  const app = express();
  app.use(express.json());
  app.use('/customer', requireCustomer, customerRoutes);
  app.use(errorHandler);
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/customer/address`;
  const request = (token, address) => fetch(base, {
    method: address === undefined ? 'GET' : 'PUT',
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(address === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(address === undefined ? {} : { body: JSON.stringify(address) }),
  });
  const address = { recipientName: 'Buyer', phone: '+15551234567', street: '1 Test St', city: 'Town', state: 'TS', postalCode: '12345', country: 'US' };
  try {
    assert.equal((await request('')).status, 401);
    assert.equal((await (await request('first')).json()).data, null);
    assert.equal((await request('first', { ...address, city: ' ' })).status, 400);
    assert.equal((await request('first', { ...address, street: 'x'.repeat(121) })).status, 400);
    assert.equal(entries.size, 0);
    const saved = await request('first', { ...address, city: ' Town ', uid: 'second' });
    assert.equal(saved.status, 200);
    assert.equal(saved.headers.get('cache-control'), 'no-store');
    assert.deepEqual((await saved.json()).data, address);
    assert.deepEqual((await (await request('first')).json()).data, address);
    assert.equal((await (await request('second')).json()).data, null);
    const replacement = { ...address, street: '2 Test St' };
    assert.equal((await request('first', replacement)).status, 200);
    assert.deepEqual((await (await request('first')).json()).data, replacement);
    assert.equal(entries.size, 1);
  } finally {
    CustomerAddress.findById = originalFind;
    CustomerAddress.findByIdAndUpdate = originalUpdate;
    server.close();
    await once(server, 'close');
    await deleteApp(firebase);
    delete process.env.FIREBASE_PROJECT_ID;
  }
});
