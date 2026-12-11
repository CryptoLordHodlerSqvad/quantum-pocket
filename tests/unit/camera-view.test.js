import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMERA_DISTANCE, CAMERA_FOV } from '../../src/render/camera-view.js';

test('camera FOV is 30 degrees', () => {
  assert.equal(CAMERA_FOV, 30);
});

test('camera distance is 4.64', () => {
  assert.equal(CAMERA_DISTANCE, 4.64);
});

test('new camera keeps the half-height of the old one at the origin', () => {
  const oldHalf = 3 * Math.tan((22.5 * Math.PI) / 180);
  const newHalf = CAMERA_DISTANCE * Math.tan((CAMERA_FOV * Math.PI) / 360);
  assert.ok(Math.abs(newHalf - oldHalf) <= 0.002);
});

test('main.js no longer defines CAMERA_DISTANCE', () => {
  const main = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.ok(!main.includes('CAMERA_DISTANCE'));
});
