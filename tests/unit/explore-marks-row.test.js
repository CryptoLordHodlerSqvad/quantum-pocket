import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const marks = readFileSync(new URL('../../src/ui/explore-marks.js', import.meta.url), 'utf8');

test('explore-marks exports createExploreMarks', () => {
  assert.ok(marks.includes('export function createExploreMarks('));
});

test('explore-marks is decorative SVG built without innerHTML or listeners', () => {
  for (const token of ['aria-hidden', 'createElementNS', "'http://www.w3.org/2000/svg'", "'--f'", 'explore-tick']) {
    assert.ok(marks.includes(token), `missing ${token}`);
  }
  assert.ok(marks.includes("from '../chapters/marks.js'"));
  assert.ok(!marks.includes('innerHTML'));
  assert.ok(!marks.includes('addEventListener'));
});
