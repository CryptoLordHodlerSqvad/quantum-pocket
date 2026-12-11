import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const exploreCss = await readFile(new URL('css/explore.css', root), 'utf8');

test('the box keeps 240 px at 640 px high', () => {
  assert.ok(exploreCss.includes('100svh - 400px'));
});

test('the marks row overlaps the strip margin and the slider row', () => {
  assert.ok(exploreCss.includes('margin: -6px 56px -10px'));
});

test('the tick sits inside the marks row', () => {
  const tick = exploreCss.match(/\.explore-tick \{[^}]*\}/);
  assert.ok(tick);
  assert.ok(tick[0].includes('top: 20px'));
});
