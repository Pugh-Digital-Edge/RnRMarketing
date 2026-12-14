import test from 'node:test';
import assert from 'node:assert/strict';
import { jobCost } from '../src/libs/job-cost.mjs';

test('campaign costs use all booked jobs, even if one lead books several', () => {
  assert.deepEqual(jobCost(2400, 20, 6), { perLead: 120, perJob: 400 });
  assert.deepEqual(jobCost(105.75, 1, 3), { perLead: 105.75, perJob: 35.25 });
  assert.deepEqual(jobCost(0, 1, 1), { perLead: 0, perJob: 0 });
});

test('zero bookings leave cost per job unknown without losing cost per lead', () => {
  assert.deepEqual(jobCost(80, 2, 0), { perLead: 40, perJob: null });
});

test('campaign costs reject invalid amounts, empty fields and fractional counts', () => {
  for (const value of [NaN, Infinity, -1, undefined]) assert.equal(jobCost(value, 3, 2).field, 'spend');
  for (const value of [NaN, Infinity, -1, 1.1]) {
    assert.equal(jobCost(50, value, 0).field, 'leads');
    assert.equal(jobCost(50, 3, value).field, 'bookings');
  }
  assert.equal(jobCost(50, 0, 0).field, 'leads');
});
