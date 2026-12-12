import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('chapter screen creates the details with the window and passes them in the context', async () => {
  const source = await read('../../src/ui/chapter-screen.js');
  assert.match(source, /import \{ createDetails \} from '\.\/details\/details\.js';/);
  assert.match(source, /createDetails\(\{ doc, sound, win: doc\.defaultView \}\)/);
  assert.match(source, /const context = \{[^}]*\bdetails\b[^}]*\};/);
});

test('chapter screen silent sound has a stamp and open resets the details', async () => {
  const source = await read('../../src/ui/chapter-screen.js');
  assert.match(source, /const SILENT = \{.*stamp\(\) \{\}.*\};/);
  assert.match(source, /for \(const part of \[aid, run, details\]\) part\.reset\(\);/);
});

test('chapter screen stays within the repo file limit', async () => {
  const source = await read('../../src/ui/chapter-screen.js');
  assert.ok(source.split('\n').length <= 200);
});

test('chapter views stamp the year and thumbnail the curves through details', async () => {
  const source = await read('../../src/ui/chapter-views.js');
  assert.match(source, /details\.year\(chapter\)/);
  assert.match(source, /context\.details\.thumb\(/);
});

test('chapter result draws the nature curves', async () => {
  const source = await read('../../src/ui/chapter-result.js');
  assert.match(source, /drawCurves\(chart\.element\)/);
});
