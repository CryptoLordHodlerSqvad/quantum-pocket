import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROGRESS_KEY,
  loadProgress,
  notebookOf,
  saveProgress,
  snapshotOf,
  withChapter,
} from '../../src/state/progress.js';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

const snapshotOne = { stage: 'explore', hypothesis: 'quanta', tried: ['slit-a'], temperature: 0.5, challenges: [] };
const snapshotTwo = { stage: 'read', hypothesis: null, tried: [], temperature: null, challenges: [] };
const notebookOne = { found: ['f1'], seen: ['s1'] };

const onChapterOne = { chapter: 'ch01', snapshot: snapshotOne, notebook: notebookOne };

test('withChapter keeps the chapter left behind in others', () => {
  const next = withChapter(onChapterOne, 'ch02', snapshotTwo, undefined);
  assert.equal(next.chapter, 'ch02');
  assert.deepEqual(next.others.ch01, { snapshot: snapshotOne, notebook: notebookOne });
  assert.equal(next.others.ch02, undefined);
});

test('withChapter back to the first chapter moves the second one to others', () => {
  const onChapterTwo = withChapter(onChapterOne, 'ch02', snapshotTwo, undefined);
  const back = withChapter(onChapterTwo, 'ch01', snapshotOne, notebookOne);
  assert.equal(back.chapter, 'ch01');
  assert.deepEqual(back.others.ch02, { snapshot: snapshotTwo });
  assert.equal('ch01' in back.others, false);
});

test('snapshotOf and notebookOf read the current and the other chapters', () => {
  const next = withChapter(onChapterOne, 'ch02', snapshotTwo, undefined);
  assert.equal(snapshotOf(next, 'ch02'), snapshotTwo);
  assert.equal(snapshotOf(next, 'ch01'), snapshotOne);
  assert.equal(notebookOf(next, 'ch01'), notebookOne);
  assert.equal(notebookOf(next, 'ch02'), undefined);
  assert.equal(snapshotOf(next, 'ch03'), null);
});

test('others survive a save and a load', () => {
  const storage = fakeStorage();
  const next = withChapter(onChapterOne, 'ch02', snapshotTwo, undefined);
  assert.equal(saveProgress(storage, next.chapter, next.snapshot, next.notebook, next.others), true);
  const loaded = loadProgress(storage);
  assert.equal(loaded.chapter, 'ch02');
  assert.deepEqual(loaded.others, next.others);
});

test('an others entry with an invalid snapshot or a bad key is dropped on load', () => {
  const raw = JSON.stringify({
    version: 1,
    chapter: 'ch02',
    snapshot: snapshotTwo,
    others: {
      ch01: { snapshot: { ...snapshotOne, stage: 'boss' } },
      x: { snapshot: snapshotOne },
      ch03: { snapshot: snapshotOne },
    },
  });
  const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
  assert.deepEqual(Object.keys(loaded.others), ['ch03']);
});

test('an old save without others loads without an others key', () => {
  const raw = JSON.stringify({ version: 1, chapter: 'ch01', snapshot: snapshotOne });
  const loaded = loadProgress(fakeStorage({ [PROGRESS_KEY]: raw }));
  assert.equal(loaded.chapter, 'ch01');
  assert.equal('others' in loaded, false);
});
