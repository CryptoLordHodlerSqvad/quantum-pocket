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
  stage: 'predict',
  hypothesis: 'quanta',
  tried: [],
  temperature: null,
  challenges: [],
};

test('a numeric prediction survives a round trip', () => {
  const storage = fakeStorage();
  saveProgress(storage, 'ch01', { ...snapshot, prediction: 1.4 });
  assert.equal(loadProgress(storage).snapshot.prediction, 1.4);
});

test('a non-finite prediction written raw makes the snapshot invalid', () => {
  const raw = `{"version":1,"chapter":"ch01","snapshot":{${JSON.stringify(snapshot).slice(1, -1)},"prediction":Infinity}}`;
  const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
  assert.equal(loaded.chapter, null);
  assert.equal(loaded.snapshot, null);
});

test('a prediction that parses to Infinity makes the snapshot invalid', () => {
  const raw = `{"version":1,"chapter":"ch01","snapshot":{${JSON.stringify(snapshot).slice(1, -1)},"prediction":1e400}}`;
  assert.equal(JSON.parse(raw).snapshot.prediction, Infinity);
  const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
  assert.equal(loaded.chapter, null);
  assert.equal(loaded.snapshot, null);
});
