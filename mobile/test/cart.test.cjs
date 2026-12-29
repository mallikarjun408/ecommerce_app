const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const filename = path.resolve(__dirname, '../src/cart.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const loaded = new Module(filename, module);
loaded.filename = filename;
loaded.paths = module.paths;
loaded._compile(compiled, filename);
const { setQuantity, cartCount, cartTotal } = loaded.exports;

const product = overrides => ({ _id: 'p1', name: 'Product', price: 4, ...overrides });

test('cart observes minimum, increment and fractional stock without rounding up', () => {
  const item = product({ unit: 'kg', minimumQuantity: 0.25, orderIncrement: 0.1, stock: { quantity: 0.53, trackInventory: true, allowBackorder: false } });
  let cart = setQuantity({}, item, 0.25);
  cart = setQuantity(cart, item, 0.35);
  assert.equal(cart.p1.quantity, 0.35);
  assert.equal(cartTotal(cart), 1.4);
  cart = setQuantity(cart, item, 0.55);
  assert.equal(cart.p1.quantity, 0.45);
  assert.throws(() => setQuantity(cart, item, 0.5), /minimum and increment/);
  assert.deepEqual(setQuantity(cart, item, 0), {});
});

test('cart does not add below-minimum stock and retains legacy piece behavior', () => {
  const unavailable = product({ unit: 'l', minimumQuantity: 0.5, orderIncrement: 0.25, stock: { quantity: 0.4, trackInventory: true, allowBackorder: false } });
  assert.deepEqual(setQuantity({}, unavailable, 0.5), {});
  const legacy = product({});
  const cart = setQuantity({}, legacy, 2);
  assert.equal(cart.p1.quantity, 2);
  assert.equal(cartCount(cart), 1);
  assert.throws(() => setQuantity(cart, legacy, 1.5), /minimum and increment/);
});
