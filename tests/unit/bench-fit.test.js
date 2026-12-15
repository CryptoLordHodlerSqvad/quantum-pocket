import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_SCALE, fitToView } from '../../src/render/bench-layout.js';

const view = { aspect: 1, halfHeight: 1, distance: 3 };

test('fitToView keeps a centred bench inside the margin', () => {
  assert.ok(Math.abs(fitToView([[1, 0, 0], [-1, 0, 0]], view) - 0.9) < 1e-12);
});

test('fitToView shrinks more for a corner nearer the camera', () => {
  const near = fitToView([[1, 0, 0.5]], view);
  assert.ok(Math.abs(near - (0.9 * 3) / (3 + 0.9 * 0.5)) < 1e-12);
  assert.ok(near < fitToView([[1, 0, 0]], view));
});

test('fitToView lets the vertical limit win when it is tighter', () => {
  const wide = { aspect: 4, halfHeight: 1, distance: 3 };
  assert.ok(Math.abs(fitToView([[0, 2, 0]], wide) - 0.45) < 1e-12);
});

test('fitToView is capped at MAX_SCALE', () => {
  assert.equal(fitToView([[0.1, 0.1, 0]], view), MAX_SCALE);
});

test('fitToView falls back to 1 for invalid view or empty corners', () => {
  assert.equal(fitToView([[1, 0, 0]], { ...view, aspect: 0 }), 1);
  assert.equal(fitToView([[1, 0, 0]], { ...view, distance: NaN }), 1);
  assert.equal(fitToView([], view), 1);
});
