const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');
const { Category, Product } = require('../dist/models');
const { controllers } = require('../dist/container');
const { create: createProduct, update: updateProduct } = controllers.products;
const { update: updateCategory } = controllers.categories;
const { errorHandler } = require('../dist/middleware/error.middleware');

test('catalog routes enforce category units when creating products and changing categories', async () => {
  const category = new Category({ name: 'Vegetables', slug: 'vegetables', allowedUnits: ['kg', 'piece'] });
  const originalFind = Category.findById;
  const originalExists = Product.exists;
  const originalProductFind = Product.findById;
  const originalProductSave = Product.prototype.save;
  const originalCategorySave = Category.prototype.save;
  let savedProduct = false;
  let conflictingProduct = false;
  Category.findById = async id => String(id) === String(category._id) ? category : null;
  Product.exists = async () => conflictingProduct ? { _id: 'existing' } : null;
  Product.prototype.save = async function () { savedProduct = true; return this; };
  Category.prototype.save = async function () { return this; };
  const app = express();
  app.use(express.json());
  app.post('/products', createProduct);
  app.put('/products/:id', updateProduct);
  app.put('/categories/:id', updateCategory);
  app.use(errorHandler);
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = (method, path, body) => fetch(`${base}${path}`, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = {
    name: 'Carrots', slug: 'carrots', sku: 'CARROT', description: 'Fresh', price: 4,
    category: String(category._id), unit: 'kg', minimumQuantity: 0.25, orderIncrement: 0.1,
    stock: { quantity: 2.5 }, images: [{ url: 'https://example.com/carrot.jpg' }],
  };
  try {
    const valid = await send('POST', '/products', data);
    assert.equal(valid.status, 201);
    const result = await valid.json();
    assert.equal(result.data.minimumQuantity, 0.25);
    assert.equal(result.data.orderIncrement, 0.1);
    assert.equal(result.data.images[0].url, 'https://example.com/carrot.jpg');
    assert.equal(savedProduct, true);
    savedProduct = false;
    assert.equal((await send('POST', '/products', { ...data, unit: 'l' })).status, 400);
    assert.equal(savedProduct, false);

    conflictingProduct = true;
    assert.equal((await send('PUT', `/categories/${category._id}`, { allowedUnits: ['piece'] })).status, 400);
    conflictingProduct = false;
    assert.equal((await send('PUT', `/categories/${category._id}`, { allowedUnits: ['piece'] })).status, 200);

    const existing = new Product({ ...data, unit: 'piece', minimumQuantity: 1, orderIncrement: 1, stock: { quantity: 3, trackInventory: false, allowBackorder: true } });
    Product.findById = async () => existing;
    assert.equal((await send('PUT', `/products/${existing._id}`, { stock: { quantity: 4 } })).status, 200);
    assert.equal(existing.stock.quantity, 4);
    assert.equal(existing.stock.trackInventory, false);
    assert.equal(existing.stock.allowBackorder, true);
  } finally {
    server.close();
    await once(server, 'close');
    Category.findById = originalFind;
    Product.exists = originalExists;
    Product.findById = originalProductFind;
    Product.prototype.save = originalProductSave;
    Category.prototype.save = originalCategorySave;
  }
});
