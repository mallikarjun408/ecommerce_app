const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');

process.env.VERCEL = '1';
process.env.GOOGLE_CLIENT_ID = 'test-client-id';
process.env.ADMIN_GOOGLE_EMAILS = 'owner@gmail.com,staff@company.example';
process.env.ADMIN_SESSION_SECRET = 'a'.repeat(64);

const { OAuth2Client } = require('google-auth-library');
OAuth2Client.prototype.verifyIdToken = async ({ idToken, audience }) => {
  assert.equal(audience, 'test-client-id');
  if (idToken === 'invalid') throw new Error('Invalid token');
  const identities = {
    owner: { sub: '1', email: 'Owner@gmail.com', email_verified: true },
    workspace: { sub: '2', email: 'staff@company.example', email_verified: true, hd: 'company.example' },
    stranger: { sub: '3', email: 'stranger@gmail.com', email_verified: true },
    unverified: { sub: '4', email: 'owner@gmail.com', email_verified: false },
    nonGoogle: { sub: '5', email: 'staff@company.example', email_verified: true },
  };
  return { getPayload: () => identities[idToken] };
};

const mongo = require('../dist/config/mongo');
mongo.connectMongo = async () => {};
const mongoose = require('mongoose');
let count = 0;
let fail = false;
mongoose.connection.db = {
  collection: () => ({
    createIndex: async () => 'expiresAt_1',
    findOneAndUpdate: async () => {
      if (fail) throw new Error('test database failure');
      return { count: ++count };
    },
  }),
};

const app = require('../dist/index').default;

test('Google admin login verifies identities and fails closed', async () => {
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api/v1/admin`;
  const login = body => fetch(`${base}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const protectedRoute = token => fetch(`${base}/not-a-route`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  try {
    const config = await fetch(`${base}/auth/config`);
    assert.deepEqual((await config.json()).data, { clientId: 'test-client-id' });
    assert.equal((await protectedRoute()).status, 401);
    assert.equal((await login({ password: 'old-password' })).status, 400);
    assert.equal((await login({ credential: 'invalid' })).status, 401);
    assert.equal((await login({ credential: 'stranger' })).status, 403);
    assert.equal((await login({ credential: 'unverified' })).status, 403);
    assert.equal((await login({ credential: 'nonGoogle' })).status, 403);
    assert.equal((await login({ credential: 'workspace' })).status, 200);
    const response = await login({ credential: 'owner' });
    assert.equal(response.status, 200);
    const { data: { token } } = await response.json();
    assert.equal((await protectedRoute(token)).status, 404);
    assert.equal((await protectedRoute(`${token.split('.')[0]}.${'0'.repeat(64)}`)).status, 401);
    assert.equal((await protectedRoute(`${token}.extra`)).status, 401);

    process.env.ADMIN_GOOGLE_EMAILS = 'staff@company.example';
    assert.equal((await protectedRoute(token)).status, 401);
    process.env.ADMIN_GOOGLE_EMAILS = 'owner@gmail.com,staff@company.example';
    const now = Date.now;
    Date.now = () => now() + 8 * 60 * 60 * 1000;
    try {
      assert.equal((await protectedRoute(token)).status, 401);
    } finally {
      Date.now = now;
    }
    delete process.env.ADMIN_SESSION_SECRET;
    assert.equal((await protectedRoute()).status, 503);
    process.env.ADMIN_SESSION_SECRET = 'a'.repeat(64);

    for (let i = 0; i < 3; i++) assert.equal((await login({ credential: 'stranger' })).status, 403);
    const limited = await login({ credential: 'owner' });
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get('retry-after')) > 0);

    fail = true;
    assert.equal((await login({ credential: 'owner' })).status, 503);
  } finally {
    server.close();
    await once(server, 'close');
  }
});
