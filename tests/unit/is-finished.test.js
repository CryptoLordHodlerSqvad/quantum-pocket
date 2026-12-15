import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isFinished } from '../../src/state/progress.js';

test('a snapshot at the history stage is finished', () => {
  assert.equal(isFinished({ stage: 'history' }), true);
});

test('a snapshot flagged finished is finished', () => {
  assert.equal(isFinished({ stage: 'read', finished: true }), true);
});

test('a snapshot in an earlier stage is not finished', () => {
  assert.equal(isFinished({ stage: 'explore' }), false);
});

test('a snapshot explicitly not finished is not finished', () => {
  assert.equal(isFinished({ stage: 'explore', finished: false }), false);
});
