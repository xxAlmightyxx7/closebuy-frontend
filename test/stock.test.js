// Run with: node --test
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// nearby.js runs in the browser, so give it only what these rules need.
function rules(stock) {
  const page = vm.createContext({ document: { addEventListener() {} }, state: { stock, items: [] }, sellsType: () => true, fits: () => true });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'nearby.js'), 'utf8'), page);
  return { may: page.mayHave({ id: 's' }, { name: 'Rice', type: 'Rice' }), row: page.stockOf({ id: 's' }, { name: 'Rice', type: 'Rice' }) };
}
const said = (source, in_stock) => ({ store_id: 's', type: 'Rice', item: null, source, in_stock });
// Rows are newest first, as the backend sends them.

test('one shopper who did not find it does not hide the store', () => {
  const { may, row } = rules([said('shopper', false)]);
  assert.equal(may, true);
  assert.equal(row, null);
});
test('a shopper never overrides the store, either way', () => {
  assert.equal(rules([said('shopper', false), said('store', true)]).row.source, 'store');
  assert.equal(rules([said('shopper', true), said('store', false)]).may, false);
});
test("the store's own no hides it", () => assert.equal(rules([said('store', false)]).may, false));
test("a shopper's yes counts until a later shopper disagrees", () => {
  assert.equal(rules([said('shopper', true)]).row.in_stock, true);
  assert.equal(rules([said('shopper', false), said('shopper', true)]).row, null);
});
