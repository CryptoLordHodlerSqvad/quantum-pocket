import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { STAGE_STYLE } from '../../src/ui/screen-style.js';

const root = new URL('../../', import.meta.url);
const [plateCss, environmentsCss] = await Promise.all([
  readFile(new URL('css/plate.css', root), 'utf8'),
  readFile(new URL('css/environments.css', root), 'utf8'),
]);

test('plate.css paints the chart on the plate glass, not on the paper', () => {
  assert.ok(plateCss.includes("[data-style='plate'] #chapter-stage .chart:not(.chart-thumb) {"));
  assert.ok(plateCss.includes('background: linear-gradient(var(--glass-2), var(--glass));'));
  assert.ok(plateCss.includes('border: 1px solid var(--line);'));
});

test('the light plate environment defines the glass tokens', () => {
  const block = environmentsCss.match(/\[data-style='plate'\] \{[^}]*\}/)?.[0] ?? '';
  assert.ok(block.includes('--glass: #050506;'));
  assert.ok(block.includes('--glass-2: #0d0e11;'));
});

test('the verdict wears the plate with nature and no other stage does', () => {
  assert.equal(STAGE_STYLE.nature, STAGE_STYLE.verdict);
  assert.equal(STAGE_STYLE.explore, undefined);
});
