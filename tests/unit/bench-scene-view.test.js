import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const benchScene = await readFile(new URL('src/render/bench-scene.js', root), 'utf8');

test('bench scene clears the camera crop when hidden and when the view resets', () => {
  assert.ok(benchScene.split('clearViewOffset').length - 1 >= 2);
});

test('bench scene crops the camera once for zoom', () => {
  assert.equal(benchScene.split('setViewOffset').length - 1, 1);
});

test('bench scene exports setView', () => {
  assert.ok(benchScene.includes('setView,'));
});
