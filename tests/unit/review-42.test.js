import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withChapter, snapshotOf } from '../../src/state/progress.js';
import { interpolateStops } from '../../src/chapters/ch02.js';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

const snapshotOne = { stage: 'explore', hypothesis: 'quanta', tried: ['slit-a'], temperature: 0.5, challenges: [] };
const snapshotTwo = { stage: 'read', hypothesis: null, tried: [], temperature: null, challenges: [] };

test('main reads and writes the per-chapter save', async () => {
  const source = await read('../../src/main.js');
  assert.match(source, /savedChapter = \(\) => snapshotOf\(progress, CHAPTER\)/);
  assert.ok(source.includes('withChapter(progress, CHAPTER, snapshot, notebook)'));
  assert.ok(source.includes('saveProgress(storage, CHAPTER, snapshot, notebook, progress.others)'));
});

test('replaceProgress archives the outgoing chapter in others', async () => {
  const source = await read('../../src/main.js');
  const line = source.split('\n').find((text) => text.includes('function replaceProgress'));
  assert.ok(line.includes('withChapter(progress, next.chapter'));
  assert.ok(line.includes('merged.others'));
});

test('withChapter keeps the outgoing chapter in others', () => {
  const before = { chapter: 'ch02', snapshot: snapshotTwo };
  const next = withChapter(before, 'ch01', snapshotOne);
  assert.deepEqual(next.others.ch02, { snapshot: snapshotTwo });
  assert.equal(snapshotOf(next, 'ch02'), snapshotTwo);
});

test('interpolateStops returns a hex colour for a visible wavelength', () => {
  assert.match(interpolateStops(760), /^#[0-9a-f]{6}$/);
});
