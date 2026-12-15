import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAVITY, EXPLORE_SUN, TUBE_SEGMENTS } from '../../src/render/explore-view.js';

test('explore cavity is a long cylinder: length 2 over radius 0.7', () => {
  assert.equal(CAVITY.length, 2);
  assert.equal(CAVITY.radius, 0.7);
  assert.ok(Math.abs(CAVITY.length / (2 * CAVITY.radius) - 1.43) < 0.01);
});

test('explore tube is smooth: 96 radial segments', () => {
  assert.equal(TUBE_SEGMENTS, 96);
});

test('explore sun lights the cavity from the left, above and in front', () => {
  const [x, y, z] = EXPLORE_SUN;
  assert.ok(x < 0);
  assert.ok(y > 0);
  assert.ok(z > 0);
});

test('explore hole is unchanged', () => {
  assert.equal(CAVITY.hole, 0.27);
});
