import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scale, niceTicks } from '../../src/ui/chart.js';

test('scale maps the domain linearly onto the range', () => {
  assert.equal(scale([0, 10], [0, 100])(2.5), 25);
});

test('scale inverts when the range is descending', () => {
  assert.equal(scale([0, 1], [200, 0])(1), 0);
});

test('scale maps the upper temperature bound to the plot edge', () => {
  assert.equal(scale([273, 1773], [32, 312])(1773), 312);
});

test('niceTicks lists the multiples of the step inside the range', () => {
  assert.deepEqual(niceTicks(200, 1474, 400), [400, 800, 1200]);
});

test('niceTicks keeps fractional steps and both ends of the range', () => {
  assert.deepEqual(niceTicks(0, 1.5, 0.5), [0, 0.5, 1, 1.5]);
});
