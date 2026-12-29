const assert = require('node:assert/strict');
const { test } = require('node:test');
const { Category, Product, Order } = require('../dist/config/schemas');

const product = overrides => new Product({
  name: 'Test product', slug: 'test-product', sku: 'TEST', description: 'Test', price: 4,
  ...overrides,
});

test('categories validate allowed units and image URLs', async () => {
  const category = new Category({ name: 'Vegetables', slug: 'vegetables', allowedUnits: ['kg', 'piece'], imageUrl: 'https://example.com/image.jpg' });
  await category.validate();
  category.allowedUnits = [];
  await assert.rejects(category.validate(), /Select at least one unit/);
  category.allowedUnits = ['kg', 'kg'];
  await assert.rejects(category.validate(), /without duplicates/);
  category.allowedUnits = ['kg'];
  category.imageUrl = 'javascript:alert(1)';
  await assert.rejects(category.validate(), /HTTP or HTTPS/);
});

test('products validate measurement precision and preserve legacy defaults', async () => {
  const legacy = product({});
  await legacy.validate();
  assert.equal(legacy.unit, 'piece');
  assert.equal(legacy.minimumQuantity, 1);
  assert.equal(legacy.orderIncrement, 1);

  const produce = product({ unit: 'kg', minimumQuantity: 0.25, orderIncrement: 0.125, stock: { quantity: 2.375 } });
  await produce.validate();
  produce.orderIncrement = 0.0001;
  await assert.rejects(produce.validate(), /three decimal places/);
  produce.orderIncrement = 0;
  await assert.rejects(produce.validate(), /positive/);
  produce.unit = 'piece';
  produce.orderIncrement = 1;
  await assert.rejects(produce.validate(), /whole number for pieces/);
  produce.minimumQuantity = 1;
  produce.stock.quantity = 1;
  produce.images = [{ url: 'not-an-image-url' }];
  await assert.rejects(produce.validate(), /HTTP or HTTPS/);
});

test('order lines support fractional measurements but not fractional pieces', async () => {
  const address = { street: '1 Test', city: 'Test', state: 'Test', postalCode: '00000', country: 'Test' };
  const order = new Order({
    orderNumber: 'TEST', subtotal: 2, tax: 0, shipping: 0, total: 2,
    billingAddress: address, shippingAddress: address,
    items: [{ productName: 'Test', productSlug: 'test', quantity: 0.5, unit: 'l', price: 4, total: 2 }],
  });
  await order.validate();
  order.items[0].unit = 'piece';
  await assert.rejects(order.validate(), /whole number for pieces/);
});
