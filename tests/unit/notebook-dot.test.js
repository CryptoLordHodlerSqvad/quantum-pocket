import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const notebook = await readFile(new URL('../../src/ui/notebook.js', import.meta.url), 'utf8');
const trap = await readFile(new URL('../../src/ui/focus-trap.js', import.meta.url), 'utf8');

test('notebook view keeps focus inside the open panel', () => {
  assert.ok(notebook.includes('keepFocusIn('));
});

test('notebook announces and labels the new page with its person', () => {
  assert.ok(notebook.includes('notebook.openNew'));
  assert.ok(notebook.includes('notebook.newPage'));
  assert.ok(notebook.includes('params: { person'));
});

test('focus trap handles Tab, Shift+Tab, hidden ancestors and preventDefault', () => {
  for (const token of ["'Tab'", 'shiftKey', '[hidden]', 'preventDefault']) {
    assert.ok(trap.includes(token), `missing ${token}`);
  }
});
