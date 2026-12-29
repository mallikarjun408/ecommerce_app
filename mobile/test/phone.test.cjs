const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const filename = path.resolve(__dirname, '../src/phone.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText;
const loaded = new Module(filename, module);
loaded.filename = filename;
loaded.paths = module.paths;
loaded._compile(compiled, filename);
const { internationalPhoneNumber, phoneCountries } = loaded.exports;

test('phone entry converts national and international numbers to E.164', () => {
  assert.equal(internationalPhoneNumber('(650) 555-3434', 'US'), '+16505553434');
  assert.equal(internationalPhoneNumber('+1 650 555 3434', 'US'), '+16505553434');
  assert.equal(internationalPhoneNumber('020 7946 0018', 'GB'), '+442079460018');
  assert.equal(internationalPhoneNumber('98765 43210', 'IN'), '+919876543210');
  assert.ok(phoneCountries.some(country => country.code === 'IN' && country.callingCode === '+91'));
  assert.ok(phoneCountries.some(country => country.code === 'GB' && country.callingCode === '+44'));
});

test('phone entry rejects invalid and mismatched numbers', () => {
  assert.throws(() => internationalPhoneNumber('', 'US'), /valid phone number/i);
  assert.throws(() => internationalPhoneNumber('phone 6505553434', 'US'), /valid phone number/i);
  assert.throws(() => internationalPhoneNumber('123', 'US'), /valid phone number/i);
  assert.throws(() => internationalPhoneNumber('+44 20 7946 0018', 'US'), /selected country code/i);
});
