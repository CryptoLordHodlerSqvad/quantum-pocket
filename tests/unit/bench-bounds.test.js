import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxCorners, rotateCorner, rotatedBounds } from '../../src/render/bench-bounds.js';

const near = (actual, expected) => {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-9, `${value} vs ${expected[i]}`));
};

test('boxCorners gives 8 distinct corners', () => {
  const corners = boxCorners([-1, -2, -3], [1, 2, 3]);
  assert.equal(new Set(corners.map((c) => c.join(','))).size, 8);
});

test('rotateCorner with zero pitch and yaw returns the point', () => {
  near(rotateCorner([1, 2, 3], 0, 0), [1, 2, 3]);
});

test('rotateCorner turns x into -z with a quarter turn of yaw', () => {
  near(rotateCorner([1, 0, 0], 0, Math.PI / 2), [0, 0, -1]);
});

test('rotateCorner turns y into z with a quarter turn of pitch', () => {
  near(rotateCorner([0, 1, 0], Math.PI / 2, 0), [0, 0, 1]);
});

test('rotateCorner keeps the length for any pitch and yaw', () => {
  const length = (v) => Math.hypot(...v);
  for (const [pitch, yaw] of [[0.3, 1.1], [-0.55, -0.6], [2.2, 0.9]]) {
    assert.ok(Math.abs(length(rotateCorner([1, 2, 3], pitch, yaw)) - length([1, 2, 3])) < 1e-9);
  }
});

test('rotatedBounds of a symmetric box is centred on the origin', () => {
  const { centre } = rotatedBounds([-1, -2, -3], [1, 2, 3], -0.6);
  near(centre, [0, 0, 0]);
});

test('rotatedBounds corners average to the origin', () => {
  const { corners } = rotatedBounds([0, 0, 0], [2, 1, 4], 0.4);
  const mean = [0, 1, 2].map((axis) => corners.reduce((sum, c) => sum + c[axis], 0) / corners.length);
  near(mean, [0, 0, 0]);
});

test('rotatedBounds gives different corners for a different yaw', () => {
  const a = rotatedBounds([0, 0, 0], [2, 1, 4], 0);
  const b = rotatedBounds([0, 0, 0], [2, 1, 4], 0.8);
  assert.notDeepEqual(a.corners, b.corners);
});
