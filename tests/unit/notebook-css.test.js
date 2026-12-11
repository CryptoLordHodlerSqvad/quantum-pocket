import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [css, html] = await Promise.all([
  readFile(new URL('../../css/notebook.css', import.meta.url), 'utf8'),
  readFile(new URL('../../index.html', import.meta.url), 'utf8'),
]);

test('index.html links the notebook stylesheet', () => {
  assert.ok(html.includes('href="./css/notebook.css"'));
});

test('notebook.css styles the panel, silhouettes and hidden text', () => {
  assert.ok(css.includes('#notebook-panel'));
  assert.ok(css.includes('max-height: 50svh'));
  assert.ok(css.includes('.notebook-silhouette'));
  assert.ok(css.includes('.visually-hidden'));
  assert.ok(css.includes('min-height: 48px'));
});
