// node tests/widget.test.js  (run `python3 ziggurat.py widget` first)
const assert = require('assert');
const W = require('../dist/Ziggurat.js');
const all = [];
W.addEntry(all, { amount: 12.5, currency: 'USD', merchant: 'Corner Bean Coffee', source: 'applepay' }, new Date(2026, 11, 2, 9, 0));
const dup = W.addEntry(all, { amount: 12.5, currency: 'USD', merchant: '', source: 'sms' }, new Date(2026, 11, 2, 9, 5));
assert.strictEqual(dup.added, false, 'Apple Pay + SMS for the same buy counts once');
assert.strictEqual(all.length, 1);
assert.deepStrictEqual(W.fromSms('Your OTP is 123456').skip, 'not a purchase');
assert.strictEqual(W.fromSms('Card purchase USD 1,234.50 at Threadline Apparel on 02/12').amount, 1234.5);
assert.strictEqual(W.num('12,50'), 12.5);
const N = W.compute(all, new Date(2026, 11, 2, 18, 0));
assert.ok(N.safeToday >= 0);
assert.strictEqual(W.buyCheck(N, 999, 'phone').bad, true);
console.log('widget tests passed');
