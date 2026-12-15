import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [renderer, cloud, scene] = await Promise.all([
  readFile(new URL('../../src/render/renderer.js', import.meta.url), 'utf8'),
  readFile(new URL('../../src/render/orbital-cloud.js', import.meta.url), 'utf8'),
  readFile(new URL('../../src/render/cloud-scene.js', import.meta.url), 'utf8'),
]);

test('renderer enables local clipping for the orbital slice', () => {
  assert.ok(renderer.includes('localClippingEnabled = true'));
});

test('orbital cloud clips to a slice through the nucleus', () => {
  assert.ok(cloud.includes('new Plane(new Vector3(0, 0, 1), 0)'));
  assert.ok(cloud.includes('new Plane(new Vector3(0, 0, -1), 0)'));
  assert.ok(cloud.includes('clippingPlanes'));
  assert.ok(cloud.includes('needsUpdate = true'));
  assert.ok(cloud.includes('setSlice('));
});

test('cloud scene wraps the orbital cloud for the explore stage', () => {
  assert.ok(scene.includes("import { createOrbitalCloud } from './orbital-cloud.js'"));
  assert.ok(scene.includes('holeRect'));
  assert.ok(scene.includes('setColour'));
  assert.ok(scene.includes('fit'));
  assert.ok(scene.includes('setBackground'));
  assert.ok(scene.includes('new Color('));
  assert.ok(scene.includes('scene.background'));
  assert.ok(scene.includes('export function createCloudScene'));
});
