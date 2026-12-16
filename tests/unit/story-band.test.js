import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('the shared environment rule defines --paper and paints it as background-image', async () => {
  const css = await read('css/environments.css');
  const rule = css.match(/\[data-style\]\s*\{([^}]*)\}/)[1];
  assert.ok(rule.includes('--paper:'));
  assert.ok(rule.includes('background-image: var(--paper)'));
});

test('the chapter band paints the paper grid in every style', async () => {
  const css = await read('css/chapter-header.css');
  const start = css.indexOf('[data-style] .chapter-band {');
  assert.notEqual(start, -1);
  const rule = css.slice(start, css.indexOf('}', start));
  assert.ok(rule.includes('var(--paper)'));
  assert.ok(rule.includes('var(--grid-size)'));
});

test('the depth label takes the shared radius in styled screens and keeps the pill by default', async () => {
  const css = await read('css/theme.css');
  assert.ok(css.includes('[data-style] #depth-label {'));
  assert.ok(css.includes('border-radius: var(--radius)'));
  assert.ok(css.includes('#depth-label {'));
  assert.ok(css.includes('22px'));
});
