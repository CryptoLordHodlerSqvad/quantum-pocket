import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const main = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');

test('main.js loads the chapter registry and merges its dictionaries', () => {
  assert.ok(main.includes('loadRegistry()'));
  assert.ok(main.includes('mergeDictionaries(ui, registry)'));
  assert.ok(main.includes('chapters: registry'));
});

test('main.js hands the home its progress and opens other chapters by reload', () => {
  assert.ok(main.includes('home.show(progress)'));
  assert.ok(main.includes("resume: 'chapter', chapter: id"));
});

test('main.js no longer loads a single hard-coded chapter', () => {
  assert.ok(!main.includes('ch01'));
  assert.ok(!main.includes('loadChapter('));
});

test('main.js stays within the 200 line guard', () => {
  assert.ok(main.split('\n').length <= 200);
});
