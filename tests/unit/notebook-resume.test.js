import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNotebook, passedBy } from '../../src/game/notebook.js';

const chapter = {
  id: 'ch99',
  anecdotes: [
    { id: 'r', at: 'read' },
    { id: 'b', at: 'bench' },
    { id: 'vw', at: 'verdict', hypothesis: 'wien' },
    { id: 'vp', at: 'verdict', hypothesis: 'planck' },
    { id: 'e', at: 'explore' },
    { id: 'h', at: 'history' },
  ],
};

function snapshot(stage, hypothesis, tried) {
  return { stage, hypothesis, tried, temperature: null, challenges: [] };
}

test('passedBy gives the pages of the moments already passed', () => {
  assert.deepEqual(passedBy(chapter, snapshot('read', null, [])), []);
  assert.deepEqual(passedBy(chapter, snapshot('bench', 'wien', [])), ['ch99/r']);
  assert.deepEqual(passedBy(chapter, snapshot('predict', null, [])), ['ch99/r', 'ch99/b']);
  assert.deepEqual(passedBy(chapter, snapshot('verdict', 'wien', ['wien'])), ['ch99/r', 'ch99/b', 'ch99/vw']);
  assert.deepEqual(passedBy(chapter, snapshot('nature', 'planck', [])), ['ch99/r', 'ch99/b']);
  assert.deepEqual(passedBy(chapter, snapshot('hypotheses', 'wien', ['wien'])), ['ch99/r', 'ch99/b', 'ch99/vw']);
  assert.deepEqual(
    passedBy(chapter, snapshot('explore', 'planck', ['wien'])),
    ['ch99/r', 'ch99/b', 'ch99/vw', 'ch99/vp'],
  );
  assert.deepEqual(
    passedBy(chapter, snapshot('history', 'planck', [])),
    ['ch99/r', 'ch99/b', 'ch99/vp', 'ch99/e'],
  );
});

test('passedBy accepts a snapshot without tried', () => {
  assert.deepEqual(passedBy(chapter, { stage: 'bench', hypothesis: 'wien' }), ['ch99/r']);
});

test('a chosen hypothesis before the bench passes the read and bench pages', () => {
  assert.deepEqual(passedBy(chapter, snapshot('hypotheses', 'planck', [])), ['ch99/r', 'ch99/b']);
  assert.deepEqual(passedBy(chapter, snapshot('hypotheses', null, [])), ['ch99/r']);
});

test('restored pages count as new and only missing ids unlock', () => {
  const notebook = createNotebook();
  notebook.unlock(passedBy(chapter, snapshot('history', 'planck', [])));
  assert.equal(notebook.hasNew(), true);

  const saved = createNotebook({ found: ['ch99/r'], seen: ['ch99/r'] });
  assert.deepEqual(saved.unlock(passedBy(chapter, snapshot('history', 'planck', []))), ['ch99/b', 'ch99/vp', 'ch99/e']);
});
