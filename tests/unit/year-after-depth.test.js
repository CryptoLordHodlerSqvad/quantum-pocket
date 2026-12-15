import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('read view stamps the year only in the branch where the depth is chosen', async () => {
  const source = await read('../../src/ui/chapter-views.js');
  const body = source.slice(source.indexOf('export function readView'), source.indexOf('export function hypothesesView'));
  assert.match(body, /const picked = depth\(\);/);
  assert.match(body, /if \(picked === null\) \{\s*view\.append\(picker\.cards\(\), intro, more, problem\);\s*\} else \{/);
  const branch = body.indexOf('} else {');
  assert.ok(body.indexOf('details.year(chapter)') > branch);
  assert.equal(body.match(/details\.year\(chapter\)/g).length, 1);
});
