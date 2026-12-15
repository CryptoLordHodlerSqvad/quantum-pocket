import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hypothesisOf, ghostOf } from '../../src/ui/chapter-views.js';

const chapter = {
  hypotheses: [{ id: 'wien' }, { id: 'planck' }],
  prediction: {
    choices: [
      { id: 'flat', hypothesis: 'wien' },
      { id: 'unknown', hypothesis: null },
    ],
  },
};

test('hypothesisOf finds a hypothesis by id', () => {
  assert.equal(hypothesisOf(chapter, 'planck'), chapter.hypotheses[1]);
  assert.equal(hypothesisOf(chapter, 'none'), undefined);
});

test('ghostOf finds the hypothesis behind a prediction choice', () => {
  assert.equal(ghostOf(chapter, 'flat'), chapter.hypotheses[0]);
  assert.equal(ghostOf(chapter, 'unknown'), undefined);
  assert.equal(ghostOf(chapter, null), undefined);
});
