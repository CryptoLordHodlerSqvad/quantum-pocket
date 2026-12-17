import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('timeline shows the met instrument through metInstrument', async () => {
  assert.ok((await read('../../src/ui/timeline.js')).includes('metInstrument'));
});

test('main builds home without the hasLab flag', async () => {
  assert.ok(!(await read('../../src/main.js')).includes('hasLab'));
});

test('home no longer receives openQubit', async () => {
  assert.ok(!(await read('../../src/ui/home.js')).includes('openQubit'));
});
