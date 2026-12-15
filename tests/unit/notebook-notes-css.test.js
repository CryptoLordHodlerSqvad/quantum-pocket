import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [notesCss, notebookCss, indexHtml] = await Promise.all([
  readFile(new URL('css/notebook-notes.css', root), 'utf8'),
  readFile(new URL('css/notebook.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
]);

test('index.html links notebook-notes.css right after environments.css and explore.css stays last', () => {
  const links = [...indexHtml.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  const i = links.indexOf('./css/environments.css');
  assert.equal(links[i - 1], './css/notebook.css');
  assert.equal(links[i + 1], './css/notebook-notes.css');
  assert.equal(links.at(-1), './css/explore.css');
});

test('notebook-notes.css uses the notes tokens for cover, margin, tape, tabs and the formula card', () => {
  for (const token of ['var(--cover)', 'var(--margin)', 'var(--tape)', 'var(--tab)', 'var(--font-mono)']) {
    assert.ok(notesCss.includes(token), token);
  }
  for (const selector of [".notebook-tab[aria-selected='true']", '.notebook-formula', ':root[data-motion=\'reduce\'] .notebook-dot']) {
    assert.ok(notesCss.includes(selector), selector);
  }
  assert.ok(notesCss.includes('min-height: 44px'));
});

test('notebook-notes.css keeps the tabs visible and the head compact at 200 % text', () => {
  for (const rule of ['flex: none', 'align-items: flex-end', 'white-space: nowrap', 'max(50svh, min(85svh, 26rem))']) {
    assert.ok(notesCss.includes(rule), rule);
  }
});

test('notebook-notes.css has no hex colour and no handwriting font', () => {
  const text = notesCss.replaceAll(/#notebook-[\w-]*/g, '');
  assert.doesNotMatch(text, /#[0-9a-fA-F]{3,8}\b/);
  assert.equal(notesCss.includes('--font-hand'), false);
});

test('notebook.css uses handwriting only for the note and silhouette text', () => {
  const blocks = [...notebookCss.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(([, , body]) => body.includes('--font-hand'));
  assert.equal(blocks.length, 1);
  const [, selector] = blocks[0];
  assert.ok(selector.includes('#notebook-panel .chapter-note'));
  assert.ok(selector.includes('#notebook-panel .notebook-silhouette p'));
});
