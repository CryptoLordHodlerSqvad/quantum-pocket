import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('photo.css gives the frequency slider a 44 px-plus target', async () => {
  const css = await read('css/photo.css');
  assert.ok(css.includes('#explore-frequency { width: 100%; min-height: 48px; }'));
});

test('scatter.css lets the metal buttons size by content', async () => {
  const css = await read('css/scatter.css');
  assert.ok(!css.includes('flex: 1 1 30%'));
});
