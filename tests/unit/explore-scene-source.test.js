import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const exploreScene = await readFile(new URL('src/render/explore-scene.js', root), 'utf8');

test('explore hole is an unlit basic material outside tone mapping', () => {
  assert.ok(exploreScene.includes('MeshBasicMaterial'));
  assert.ok(exploreScene.includes('toneMapped: false'));
});

test('explore scene frees its tracked resources and leaves the scene on hide', () => {
  assert.ok(exploreScene.includes('disposeAll'));
  assert.ok(exploreScene.includes('scene.remove'));
});

test('explore hole lights nothing and nothing animates', () => {
  for (const banned of ['PointLight', 'SpotLight', 'emissive', 'setAnimationLoop', 'requestAnimationFrame']) {
    assert.ok(!exploreScene.includes(banned), `found ${banned}`);
  }
});
