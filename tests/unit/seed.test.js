import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedFrom } from '../../src/state/seed.js';

test('seedFrom falls back to 1 when the seed is absent', () => {
  assert.equal(seedFrom(''), 1);
});

test('seedFrom reads valid integer seeds', () => {
  assert.equal(seedFrom('?seed=42'), 42);
  assert.equal(seedFrom('?seed=0'), 0);
  assert.equal(seedFrom('?seed=4294967295'), 4294967295);
});

test('seedFrom falls back to 1 for out-of-range or non-integer seeds', () => {
  assert.equal(seedFrom('?seed=4294967296'), 1);
  assert.equal(seedFrom('?seed=-1'), 1);
  assert.equal(seedFrom('?seed=1.5'), 1);
  assert.equal(seedFrom('?seed=abc'), 1);
});
