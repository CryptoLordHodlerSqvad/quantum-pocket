import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CAVITY } from '../../src/render/explore-view.js';

const root = new URL('../../', import.meta.url);
const exploreScene = await readFile(new URL('src/render/explore-scene.js', root), 'utf8');

test('explore cavity is a long cylinder: length 2 over radius 0.7', () => {
  assert.equal(CAVITY.length, 2);
  assert.equal(CAVITY.radius, 0.7);
  assert.ok(Math.abs(CAVITY.length / (2 * CAVITY.radius) - 1.43) < 0.01);
});

test('explore tube is smooth: 96 segments along the length', () => {
  assert.ok(exploreScene.includes('TUBE_SEGMENTS = 96'));
  assert.ok(exploreScene.includes('CAVITY.length, TUBE_SEGMENTS)'));
});

test('explore sun lights the cavity from the left', () => {
  assert.ok(exploreScene.includes('sun.position.set(-2, 3, 4)'));
});

test('explore hole is unchanged', () => {
  assert.equal(CAVITY.hole, 0.27);
});
