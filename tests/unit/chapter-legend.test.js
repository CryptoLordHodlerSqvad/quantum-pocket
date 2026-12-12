import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sameCurve, natureHeight } from '../../src/ui/nature-rules.js';

test('sameCurve is true only when the ghost has the same formula', () => {
  assert.equal(sameCurve({ formula: 'planck' }, { formula: 'planck' }), true);
  assert.equal(sameCurve({ formula: 'planck' }, { formula: 'wien' }), false);
  assert.equal(sameCurve({ formula: 'planck' }, null), false);
  assert.equal(sameCurve({ formula: 'planck' }, undefined), false);
});

test('natureHeight is tall only from 760 px of viewport', () => {
  assert.equal(natureHeight(640), 240);
  assert.equal(natureHeight(759), 240);
  assert.equal(natureHeight(760), 300);
  assert.equal(natureHeight(839), 300);
  assert.equal(natureHeight(0), 240);
});

test('nature rules import nothing, so tests load them without the UI chain', () => {
  const source = readFileSync('src/ui/nature-rules.js', 'utf8');
  assert.doesNotMatch(source, /\bimport\b/);
});
