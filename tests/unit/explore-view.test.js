import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAVITY, exploreCorners, exploreOffsetY, exploreScale } from '../../src/render/explore-view.js';

test('the hole is 0.27 of the cavity, under 0.4 of its radius', () => {
  assert.ok(Math.abs(CAVITY.hole - 0.27) < 1e-9);
  assert.ok(CAVITY.hole / CAVITY.radius < 0.4);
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

test('the explore offset lowers the model by 0.13 of the frame half-height', () => {
  assert.ok(Math.abs(exploreOffsetY(1.2426) - -0.161538) < 1e-9);
  assert.ok(Math.abs(exploreOffsetY(2) - -0.26) < 1e-9);
});
