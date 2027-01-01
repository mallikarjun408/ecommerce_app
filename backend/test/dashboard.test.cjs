const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');
const { Product, Order } = require('../dist/models');
const { controllers } = require('../dist/container');
const getDashboard = controllers.dashboard.get;
const { errorHandler } = require('../dist/middleware/error.middleware');

test('dashboard validates dates and applies an inclusive UTC date range', async () => {
  let orderPipeline;
  let productPipeline;
  Product.aggregate = async pipeline => {
    productPipeline = pipeline;
    return [{ totals: [{ totalProducts: 3, activeProducts: 2, availableProducts: 1, unavailableProducts: 1, lowStockProducts: 1, attentionProducts: 1 }], alerts: [], stock: [] }];
  };
  Order.aggregate = async pipeline => {
    orderPipeline = pipeline;
    return [{ totals: [{ totalOrders: 2, deliveredOrders: 1, deliveredRevenue: 12 }], history: [{ date: '2026-02-01', orders: 1, revenue: 12 }] }];
  };
  const app = express();
  app.get('/dashboard', getDashboard);
  app.use(errorHandler);
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/dashboard`;
  try {
    const response = await fetch(`${base}?startDate=2026-02-01&endDate=2026-02-28`);
    assert.equal(response.status, 200);
    const { data } = await response.json();
    assert.equal(data.sales.averageOrderValue, 12);
    assert.equal(data.inventory.totalProducts, 3);
    assert.equal(orderPipeline[0].$match.createdAt.$gte.toISOString(), '2026-02-01T00:00:00.000Z');
    assert.equal(orderPipeline[0].$match.createdAt.$lt.toISOString(), '2026-03-01T00:00:00.000Z');
    assert.equal((await fetch(`${base}?stockPage=2`)).status, 200);
    assert.equal(productPipeline.at(-1).$facet.stock[1].$skip, 20);
    assert.equal((await fetch(`${base}?startDate=2026-02-30`)).status, 400);
    assert.equal((await fetch(`${base}?startDate=2026-03-01&endDate=2026-02-01`)).status, 400);
    assert.equal((await fetch(`${base}?stockPage=0`)).status, 400);
  } finally {
    server.close();
    await once(server, 'close');
  }
});
