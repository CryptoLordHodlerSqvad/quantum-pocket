import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceFolded } from '../../src/ui/card-source.js';

test('only the explorer depth folds the source', () => {
  assert.equal(sourceFolded('explorer'), true);
  assert.equal(sourceFolded('enthusiast'), false);
  assert.equal(sourceFolded('researcher'), false);
});

test('no depth chosen keeps the source on the card', () => {
  assert.equal(sourceFolded(null), false);
  assert.equal(sourceFolded(undefined), false);
});
