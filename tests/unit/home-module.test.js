import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('main.js builds the home through src/ui/home.js', async () => {
  const main = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /from '\.\/ui\/home\.js'/);
  assert.ok(!main.includes('createShellMenu('));
  assert.ok(!main.includes('createTimeline('));
  assert.ok(!main.includes('languagePair('));
});

test('home module keeps the qubit entry and language pair ids', async () => {
  const home = await readFile(new URL('../../src/ui/home.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.ok(home.includes('instruments'));
  assert.ok(main.includes("qubit: () => openScreen('qubit')"));
});
