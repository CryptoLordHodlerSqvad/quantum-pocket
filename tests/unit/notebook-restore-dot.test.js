import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [notebookJs, notesCss, baseCss] = await Promise.all([
  readFile(new URL('src/ui/notebook.js', root), 'utf8'),
  readFile(new URL('css/notebook-notes.css', root), 'utf8'),
  readFile(new URL('css/notebook.css', root), 'utf8'),
]);

test('notebook.js marks a restored snapshot so the next sync keeps the restored pages', () => {
  assert.ok(notebookJs.includes("const RESTORED = Symbol('restored');"));
  assert.ok(/function restore\(snapshot\) \{[^}]*moment = RESTORED;/.test(notebookJs));
  assert.ok(notebookJs.includes('moment !== RESTORED'));
});

test('notebook type sizes come from the --fs tokens, not rem literals', () => {
  for (const [name, css] of [
    ['notebook-notes.css', notesCss],
    ['--font-hand rule', baseCss],
  ]) {
    assert.doesNotMatch(css, /font-size:\s*[\d.]+rem;/, name);
  }
  assert.ok(baseCss.includes('font-size: var(--fs-l);'));
});
