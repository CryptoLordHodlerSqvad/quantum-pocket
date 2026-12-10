import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scale } from '../../src/ui/chart.js';

test('scale maps the domain linearly onto the range', () => {
  assert.equal(scale([0, 10], [0, 100])(2.5), 25);
});

test('scale inverts when the range is descending', () => {
  assert.equal(scale([0, 1], [200, 0])(1), 0);
});

test('scale maps the upper temperature bound to the plot edge', () => {
  assert.equal(scale([273, 1773], [32, 312])(1773), 312);
});
