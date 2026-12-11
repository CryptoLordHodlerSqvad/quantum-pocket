import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROGRESS_KEY, loadProgress, saveProgress } from '../../src/state/progress.js';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

const snapshot = {
  stage: 'explore',
  hypothesis: 'quanta',
  tried: ['slit-a'],
  temperature: 0.5,
  challenges: ['c1'],
};

test('the notebook survives a round trip with the snapshot', () => {
  const storage = fakeStorage();
  const notebook = { found: ['ch01/beckmann'], seen: [] };
  saveProgress(storage, 'ch01', snapshot, notebook);
  const loaded = loadProgress(storage);
  assert.deepEqual(loaded.notebook, notebook);
  assert.deepEqual(loaded.snapshot, snapshot);
});

test('a save without notebook loads without a notebook key', () => {
  const raw = JSON.stringify({ version: 1, chapter: 'ch01', snapshot });
  const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
  assert.equal('notebook' in loaded, false);
  assert.equal(loaded.chapter, 'ch01');
  assert.deepEqual(loaded.snapshot, snapshot);
});

test('an invalid notebook is dropped and keeps the chapter and snapshot', () => {
  for (const notebook of [{ found: [1], seen: [] }, 'x']) {
    const raw = JSON.stringify({ version: 1, chapter: 'ch01', snapshot, notebook });
    const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
    assert.equal('notebook' in loaded, false, JSON.stringify(notebook));
    assert.equal(loaded.chapter, 'ch01');
    assert.deepEqual(loaded.snapshot, snapshot);
  }
});

test('saving with three arguments writes no notebook key', () => {
  const storage = fakeStorage();
  saveProgress(storage, 'ch01', snapshot);
  assert.equal('notebook' in JSON.parse(storage.getItem(PROGRESS_KEY)), false);
});
