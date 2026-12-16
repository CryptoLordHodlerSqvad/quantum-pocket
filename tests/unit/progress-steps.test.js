import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROGRESS_KEY, PROGRESS_VERSION, loadProgress } from '../../src/state/progress.js';

function fakeStorage(raw) {
  return { getItem: (key) => (key === PROGRESS_KEY ? raw : null) };
}

const snapshot = {
  stage: 'bench',
  hypothesis: 'quanta',
  tried: [],
  temperature: null,
  challenges: [],
};

test('the step and the chosen values survive a reload', () => {
  const chosen = { lummerPringsheim: 0.0000123 };
  const raw = JSON.stringify({ version: PROGRESS_VERSION, chapter: 'ch01', snapshot: { ...snapshot, step: 3, chosen } });
  const loaded = loadProgress(fakeStorage(raw));
  assert.equal(loaded.chapter, 'ch01');
  assert.equal(loaded.snapshot.step, 3);
  assert.deepEqual(loaded.snapshot.chosen, chosen);
});

test('a negative step makes the progress invalid', () => {
  const raw = JSON.stringify({ version: PROGRESS_VERSION, chapter: 'ch01', snapshot: { ...snapshot, step: -1 } });
  const loaded = loadProgress(fakeStorage(raw));
  assert.equal(loaded.chapter, null);
  assert.equal(loaded.snapshot, null);
});
