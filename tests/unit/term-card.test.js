import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('the term card writes text with textContent and never innerHTML', async () => {
  const source = await read('../../src/ui/term-card.js');
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
});

test('the term card sets aria-expanded, aria-controls and aria-describedby on the term', async () => {
  const source = await read('../../src/ui/term-card.js');
  assert.match(source, /setAttribute\('aria-expanded', 'true'\)/);
  assert.match(source, /setAttribute\('aria-controls', 'term-card'\)/);
  assert.match(source, /setAttribute\('aria-describedby', 'term-card-text'\)/);
});

test('the term observer listens on the document in capture phase and stops Escape', async () => {
  const source = await read('../../src/ui/terms.js');
  assert.match(source, /'keydown'[\s\S]*\{ capture: true \}/);
  assert.match(source, /'pointerdown'[\s\S]*\{ capture: true \}/);
  assert.match(source, /event\.stopPropagation\(\)/);
});

test('the term card reads only tokens for its colours and has no animation', async () => {
  const css = await read('../../css/terms.css');
  const card = css.match(/\.term-card \{[^}]*\}/)?.[0] ?? '';
  assert.match(card, /var\(--surface\)/);
  assert.match(card, /var\(--text\)/);
  assert.match(card, /var\(--line\)/);
  assert.doesNotMatch(card, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(css, /animation/);
});
