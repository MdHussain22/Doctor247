import test from 'node:test';
import assert from 'node:assert/strict';
import { trustedOrigin, browserRequestAllowed, validBase64, isExpectedFileType, validProfileImage } from '../src/security.js';

const host = 'doctor247.onrender.com';
const prod = { prod: true };
test('only same-origin or configured HTTPS browsers can mutate production data', () => {
  assert.equal(trustedOrigin('https://' + host, host, prod), true);
  assert.equal(trustedOrigin('http://' + host, host, prod), false);
  assert.equal(trustedOrigin('https://evil.example', host, prod), false);
  assert.equal(trustedOrigin('https://' + host + '.evil.example', host, prod), false);
  assert.equal(trustedOrigin('null', host, prod), false);
  assert.equal(trustedOrigin('https://doctor247.online', host, { ...prod, origin: 'https://doctor247.online' }), true);
  assert.equal(trustedOrigin('http://localhost:5173', 'localhost:5173'), true);
});
test('browser cross-site requests without origin are rejected', () => {
  assert.equal(browserRequestAllowed({ host, 'sec-fetch-site': 'cross-site' }, prod), false);
  assert.equal(browserRequestAllowed({ host, 'sec-fetch-site': 'same-site' }, prod), false);
  assert.equal(browserRequestAllowed({ host, 'sec-fetch-site': 'same-origin' }, prod), true);
  assert.equal(browserRequestAllowed({ host }, prod), true);
  assert.equal(browserRequestAllowed({ host, origin: 'https://evil.example' }, prod), false);
});
test('base64 validation accepts large uploads without recursive regex overflow', () => {
  const large = Buffer.alloc(4 * 1024 * 1024).toString('base64');
  assert.equal(validBase64(large), true);
  for (const invalid of ['', 'abc', 'ab=c', 'a===', 'abcd!===', '====']) assert.equal(validBase64(invalid), false);
});
test('file header checking rejects mismatched file types and external image URLs', () => {
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const jpeg = Buffer.from([255, 216, 255, 224]);
  assert.equal(isExpectedFileType(png, 'image/png'), true);
  assert.equal(isExpectedFileType(png, 'image/jpeg'), false);
  assert.equal(isExpectedFileType(Buffer.from('%PDF-1.7'), 'application/pdf'), true);
  assert.equal(validProfileImage('data:image/jpeg;base64,' + jpeg.toString('base64')), true);
  assert.equal(validProfileImage('data:image/png;base64,' + jpeg.toString('base64')), false);
  assert.equal(validProfileImage('https://evil.example/pixel.png'), false);
  assert.equal(validProfileImage('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(validProfileImage(null), true);
});
