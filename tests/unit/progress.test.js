import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROGRESS_KEY,
  loadProgress,
  saveProgress,
  resumeStage,
  stepOf,
} from '../../src/state/progress.js';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

const throwingStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('full');
  },
};

const snapshot = {
  stage: 'explore',
  hypothesis: 'quanta',
  tried: ['slit-a'],
  temperature: 0.5,
  challenges: ['c1'],
};

test('saved progress survives a load with version 1', () => {
  const storage = fakeStorage();
  assert.equal(saveProgress(storage, 'ch01', snapshot), true);
  const loaded = loadProgress(storage);
  assert.equal(loaded.version, 1);
  assert.equal(loaded.chapter, 'ch01');
  assert.deepEqual(loaded.snapshot, snapshot);
});

test('empty, null and throwing storage give no save', () => {
  for (const storage of [fakeStorage(), null, undefined, throwingStorage]) {
    const loaded = loadProgress(storage);
    assert.equal(loaded.chapter, null);
    assert.equal(loaded.snapshot, null);
  }
  assert.equal(saveProgress(null, 'ch01', snapshot), false);
  assert.equal(saveProgress(throwingStorage, 'ch01', snapshot), false);
});

test('invalid stored values give no save', () => {
  const badSnapshot = { ...snapshot, tried: 'slit-a' };
  const cases = [
    'x',
    JSON.stringify({ version: 2, chapter: 'ch01', snapshot }),
    JSON.stringify({ version: 1, chapter: 'ch01', snapshot: { ...snapshot, stage: 'boss' } }),
    JSON.stringify({ version: 1, chapter: 'ch01', snapshot: badSnapshot }),
  ];
  for (const raw of cases) {
    const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
    assert.equal(loaded.chapter, null, raw);
    assert.equal(loaded.snapshot, null, raw);
  }
});

test('nature and verdict resume at predict, other stages stay', () => {
  assert.equal(resumeStage('nature'), 'predict');
  assert.equal(resumeStage('verdict'), 'predict');
  assert.equal(resumeStage('explore'), 'explore');
  assert.equal(resumeStage('read'), 'read');
});

test('the prediction survives a round trip', () => {
  const storage = fakeStorage();
  saveProgress(storage, 'ch01', { ...snapshot, prediction: 'line' });
  assert.equal(loadProgress(storage).snapshot.prediction, 'line');
});

test('a snapshot saved before the prediction key loads without a prediction key', () => {
  const storage = fakeStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 1, chapter: 'ch01', snapshot }) });
  const loaded = loadProgress(storage);
  assert.equal(loaded.chapter, 'ch01');
  assert.equal('prediction' in loaded.snapshot, false);
});

test('a prediction that is neither a string nor a number makes the snapshot invalid', () => {
  const raw = JSON.stringify({ version: 1, chapter: 'ch01', snapshot: { ...snapshot, prediction: true } });
  const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
  assert.equal(loaded.chapter, null);
  assert.equal(loaded.snapshot, null);
});

test('stepOf maps each stage to its chapter step', () => {
  assert.equal(stepOf('read'), 1);
  assert.equal(stepOf('hypotheses'), 1);
  assert.equal(stepOf('predict'), 2);
  assert.equal(stepOf('nature'), 2);
  assert.equal(stepOf('verdict'), 2);
  assert.equal(stepOf('explore'), 3);
  assert.equal(stepOf('history'), 3);
});

test('stepOf and resumeStage know the bench stage', () => {
  assert.equal(stepOf('bench'), 2);
  assert.equal(resumeStage('bench'), 'bench');
});

test('the bench survives a round trip', () => {
  const storage = fakeStorage();
  const benched = { ...snapshot, stage: 'bench', bench: { source: 'cavity' } };
  saveProgress(storage, 'ch01', benched);
  assert.deepEqual(loadProgress(storage).snapshot, benched);
});

test('a snapshot saved before the bench key loads without a bench key', () => {
  const storage = fakeStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 1, chapter: 'ch01', snapshot }) });
  const loaded = loadProgress(storage);
  assert.equal(loaded.chapter, 'ch01');
  assert.equal('bench' in loaded.snapshot, false);
});

test('a bench that is not an object of strings makes the snapshot invalid', () => {
  const cases = ['x', null, ['a'], { source: 3 }];
  for (const bench of cases) {
    const raw = JSON.stringify({ version: 1, chapter: 'ch01', snapshot: { ...snapshot, bench } });
    const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
    assert.equal(loaded.chapter, null, JSON.stringify(bench));
    assert.equal(loaded.snapshot, null, JSON.stringify(bench));
  }
});
