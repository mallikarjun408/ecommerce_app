const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const filename = path.resolve(__dirname, '../src/checkout.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const loaded = new Module(filename, module);
loaded.filename = filename;
loaded.paths = module.paths;
loaded._compile(compiled, filename);
const { validateCheckout, submitCheckout } = loaded.exports;

const address = { recipientName: 'Buyer', phone: '+15551234567', street: '1 Test St', city: 'Town', state: 'TS', postalCode: '12345', country: 'US' };
const cart = { product: { product: { _id: 'product' }, quantity: 2 } };
const confirmation = { orderNumber: 'ORD-1', total: 8 };
const input = overrides => ({ pending: null, address, cart, saveForFuture: true, ...overrides });

function dependencies() {
  const calls = [];
  let pending;
  return {
    calls,
    getPending: () => pending,
    ports: {
      saveAddress: async value => { calls.push(['address', value]); },
      newSubmissionId: () => { calls.push(['id']); return 'submission-id'; },
      savePending: value => { calls.push(['savePending', value]); pending = value; },
      onPending: value => { calls.push(['onPending', value]); },
      submitOrder: async value => { calls.push(['submit', value]); return confirmation; },
      isActive: () => true,
    },
  };
}

test('checkout review requires a complete address and a non-empty cart', () => {
  assert.equal(validateCheckout(address, cart), null);
  assert.match(validateCheckout({ ...address, city: ' ' }, cart), /complete every delivery field/i);
  assert.match(validateCheckout({ ...address, city: 'x'.repeat(121) }, cart), /complete every delivery field/i);
  assert.match(validateCheckout(address, {}), /cart is empty/i);
});

test('checkout saves the selected address and pending order before submitting', async () => {
  const { calls, ports, getPending } = dependencies();
  assert.deepEqual(await submitCheckout(input(), ports), confirmation);
  assert.deepEqual(calls.map(call => call[0]), ['address', 'id', 'savePending', 'onPending', 'submit']);
  const order = { submissionId: 'submission-id', address, items: [{ productId: 'product', quantity: 2 }] };
  assert.deepEqual(getPending(), order);
  assert.deepEqual(calls.at(-1)[1], order);
});

test('retry submits the original pending order without saving a new address or creating another id', async () => {
  const { calls, ports } = dependencies();
  const pending = { submissionId: 'previous-id', address, items: [{ productId: 'old-product', quantity: 1 }] };
  assert.deepEqual(await submitCheckout(input({ pending, address: { ...address, city: 'Different' } }), ports), confirmation);
  assert.deepEqual(calls, [['submit', pending]]);
});

test('a failed submission retains the same order for a safe retry', async () => {
  const first = dependencies();
  first.ports.submitOrder = async () => { throw new Error('connection lost'); };
  await assert.rejects(submitCheckout(input(), first.ports), /connection lost/);
  const pending = first.getPending();
  assert.ok(pending);

  const retry = dependencies();
  assert.deepEqual(await submitCheckout(input({ pending }), retry.ports), confirmation);
  assert.deepEqual(retry.calls, [['submit', pending]]);
});

test('opting out does not update the saved address', async () => {
  const { calls, ports } = dependencies();
  await submitCheckout(input({ saveForFuture: false }), ports);
  assert.deepEqual(calls.map(call => call[0]), ['id', 'savePending', 'onPending', 'submit']);
});

test('address or pending-storage failure prevents order submission', async () => {
  const first = dependencies();
  first.ports.saveAddress = async () => { throw new Error('address unavailable'); };
  await assert.rejects(submitCheckout(input(), first.ports), /address unavailable/);
  assert.deepEqual(first.calls, []);

  const second = dependencies();
  second.ports.savePending = () => { throw new Error('storage unavailable'); };
  await assert.rejects(submitCheckout(input(), second.ports), /storage unavailable/);
  assert.deepEqual(second.calls.map(call => call[0]), ['address', 'id']);
});

test('leaving checkout during address save does not place an order', async () => {
  const { calls, ports } = dependencies();
  ports.isActive = () => false;
  assert.equal(await submitCheckout(input(), ports), null);
  assert.deepEqual(calls.map(call => call[0]), ['address']);
});
