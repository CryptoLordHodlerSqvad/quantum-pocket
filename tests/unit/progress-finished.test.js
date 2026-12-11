import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROGRESS_KEY,
  loadProgress,
  saveProgress,
  chapterStatus,
} from '../../src/state/progress.js';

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

test('the finished flag survives a round trip', () => {
  const storage = fakeStorage();
  saveProgress(storage, 'ch01', { ...snapshot, finished: true });
  assert.equal(loadProgress(storage).snapshot.finished, true);
});

test('a snapshot saved before the finished key loads without a finished key', () => {
  const storage = fakeStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 1, chapter: 'ch01', snapshot }) });
  const loaded = loadProgress(storage);
  assert.equal(loaded.chapter, 'ch01');
  assert.equal('finished' in loaded.snapshot, false);
});

test('a finished flag that is not a boolean makes the snapshot invalid', () => {
  const raw = JSON.stringify({ version: 1, chapter: 'ch01', snapshot: { ...snapshot, finished: 'yes' } });
  const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
  assert.equal(loaded.chapter, null);
  assert.equal(loaded.snapshot, null);
});

test('chapterStatus reads a missing save as new', () => {
  assert.equal(chapterStatus(null), 'new');
});

test('chapterStatus reads an unfinished chapter as resume', () => {
  assert.equal(chapterStatus({ stage: 'bench' }), 'resume');
  assert.equal(chapterStatus({ stage: 'explore' }), 'resume');
  assert.equal(chapterStatus({ stage: 'bench', finished: false }), 'resume');
});

test('chapterStatus reads a chapter at history, or finished at explore, as done', () => {
  assert.equal(chapterStatus({ stage: 'history' }), 'done');
  assert.equal(chapterStatus({ stage: 'explore', finished: true }), 'done');
});

test('chapterStatus reads a finished chapter at any other stage as again', () => {
  assert.equal(chapterStatus({ stage: 'read', finished: true }), 'again');
  assert.equal(chapterStatus({ stage: 'verdict', finished: true }), 'again');
});
