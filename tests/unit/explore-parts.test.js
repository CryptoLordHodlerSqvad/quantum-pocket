import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const parts = read('../../src/ui/explore-parts.js');
const explore = read('../../src/ui/chapter-explore.js');

test('explore-parts exports the moved DOM builders', () => {
  for (const name of ['textNode', 'rangeInput', 'controlRow', 'challengeList', 'legend']) {
    assert.ok(parts.includes(`export function ${name}(`), `missing export ${name}`);
  }
});

test('chapter-explore no longer defines the moved builders', () => {
  for (const name of ['textNode', 'rangeInput', 'controlRow', 'challengeList', 'legend']) {
    assert.ok(!explore.includes(`function ${name}(`), `still defines ${name}`);
  }
});

test('chapter-explore stays under 150 lines', () => {
  assert.ok(explore.split('\n').length <= 150);
});
