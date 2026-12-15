import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const exploreScene = await readFile(new URL('src/render/explore-scene.js', root), 'utf8');
const exploreView = await readFile(new URL('src/render/explore-view.js', root), 'utf8');

test('explore tube has lighter Lambert end faces and keeps its side colour', () => {
  assert.ok(exploreScene.includes('FACE_COLOUR = 0x6a6e75'));
  assert.ok(exploreScene.includes('TUBE_COLOUR = 0x4a4d52'));
  assert.ok(exploreScene.includes('MeshLambertMaterial'));
  assert.ok(exploreScene.includes('[tube.material, face, face]'));
});

test('explore yaw is 18 degrees', () => {
  assert.ok(exploreView.includes('(18 * Math.PI) / 180'));
});

test('the rim is a thin edge: hole plus rim under 0.42 of the radius', async () => {
  const { CAVITY } = await import('../../src/render/explore-view.js');
  assert.ok(CAVITY.rim <= 0.02);
  assert.ok((CAVITY.hole + CAVITY.rim) / CAVITY.radius < 0.42);
});
