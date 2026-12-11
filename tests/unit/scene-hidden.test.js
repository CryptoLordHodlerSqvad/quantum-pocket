import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [css, renderer] = await Promise.all([
  readFile(new URL('../../css/timeline.css', import.meta.url), 'utf8'),
  readFile(new URL('../../src/render/renderer.js', import.meta.url), 'utf8'),
]);

test('timeline.css removes the canvas from layout outside the lab', () => {
  assert.ok(css.includes('html:not(.lab-open) #app > #scene { display: none; }'));
  assert.ok(!css.includes('visibility: hidden'));
});

test('renderer.resize skips zero-sized canvases', () => {
  assert.ok(renderer.includes('clientWidth === 0'));
  assert.ok(renderer.includes('clientHeight === 0'));
});
