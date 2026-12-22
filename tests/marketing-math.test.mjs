import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { proposalCost, marketingReturn } from '../src/libs/marketing-math.mjs';

test('three-month proposal counts setup once and includes each monthly cost', () => {
  assert.deepEqual(proposalCost(501.25, 200, 900, 1.11), { monthly: 1101.11, quarter: 3804.58 });
  assert.deepEqual(proposalCost(0, 0.1, 0.2, 0), { monthly: 0.3, quarter: 0.9 });
  assert.deepEqual(proposalCost(0, 0, 0, 0), { monthly: 0, quarter: 0 });
});

test('gross-profit return deducts marketing once and can be negative', () => {
  assert.deepEqual(marketingReturn(15000, 9000, 2400), { profit: 6000, net: 3600, roi: 1.5 });
  assert.deepEqual(marketingReturn(18.7, 18.6, 0.1), { profit: 0.1, net: 0, roi: 0 });
  assert.deepEqual(marketingReturn(0, 100, 50), { profit: -100, net: -150, roi: -3 });
  assert.equal(marketingReturn(500, 200, 0), null);
});

test('incomplete, negative, fractional-cent and out-of-range amounts have no result', () => {
  for (const invalid of [undefined, null, '', '12', NaN, Infinity, -1, 1.005, 1000000000]) {
    assert.equal(proposalCost(1, 1, 1, invalid), null);
    assert.equal(proposalCost(0, invalid, 1, 1), null);
    assert.equal(marketingReturn(100, invalid, 1), null);
    assert.equal(marketingReturn(invalid, 0, 1), null);
    assert.equal(marketingReturn(1, 0, invalid), null);
  }
});

test('follow-on jobs in the guide reconcile to the calculator example and a downloadable workbook', () => {
  const guide = readFileSync(new URL('../src/content/blog/restoration-marketing-roi.md', import.meta.url), 'utf8');
  const path = guide.match(/\]\((\/downloads\/[\w-]+\.xlsx)\)/)?.[1];
  assert.ok(path, 'link to the blank Excel workbook');
  const workbook = readFileSync(new URL('../public' + path, import.meta.url));
  assert.equal(workbook.readUInt32LE(0), 0x04034b50);
  const rows = [...guide.matchAll(/^\| (\d+) \| (\d+) \| \$([\d,]+) \| \$([\d,]+) \|$/gm)];
  assert.equal(new Set(rows.map(row => row[1])).size, 1);
  assert.equal(new Set(rows.map(row => row[2])).size, 3);
  const sum = column => rows.reduce((total, row) => total + Number(row[column].replaceAll(',', '')), 0);
  assert.deepEqual(marketingReturn(sum(3), sum(4), 2400), { profit: 6000, net: 3600, roi: 1.5 });
});
