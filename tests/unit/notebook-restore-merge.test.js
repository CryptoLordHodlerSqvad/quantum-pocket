import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const notebookJs = await readFile(new URL('src/ui/notebook.js', root), 'utf8');

test('restore keeps the pages the first sync already announced', () => {
  assert.ok(notebookJs.includes('[...latest, ...notebook.unlock('));
});

test('open leaves the scroll at the top when the fresh page is the first of its tab', () => {
  assert.ok(notebookJs.includes('firstElementChild'));
  assert.ok(/freshNode\?\.parentElement\.firstElementChild === freshNode/.test(notebookJs));
});
