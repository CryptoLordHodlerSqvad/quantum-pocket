import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAVITY, exploreCorners, exploreScale } from '../../src/render/explore-view.js';

test('the hole is 0.45 of the cavity radius', () => {
  assert.ok(Math.abs(CAVITY.hole - 0.45 * CAVITY.radius) < 1e-9);
});

test('explore corners are the 8 box corners, with their lengths kept by the rotation', () => {
  const corners = exploreCorners();
  const expected = Math.hypot(CAVITY.radius, CAVITY.radius, CAVITY.length / 2);
  assert.equal(corners.length, 8);
  for (const [x, y, z] of corners) {
    assert.ok(Math.abs(Math.hypot(x, y, z) - expected) < 1e-9);
  }
});

test('explore scale is a finite positive number within the cap', () => {
  const scale = exploreScale({ aspect: 360 / 208, halfHeight: 1.2426, distance: 3 });
  assert.ok(Number.isFinite(scale));
  assert.ok(scale > 0 && scale <= 1.5);
});

test('a taller frame never gives a smaller explore scale', () => {
  const short = exploreScale({ aspect: 360 / 208, halfHeight: 1.2426, distance: 3 });
  const tall = exploreScale({ aspect: 360 / 208, halfHeight: 2, distance: 3 });
  assert.ok(short <= tall);
});

test('an invalid view gives scale 1', () => {
  assert.equal(exploreScale({ aspect: 0, halfHeight: 1, distance: 3 }), 1);
});
