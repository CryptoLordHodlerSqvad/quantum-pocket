import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOURNEY, isJourneyEarned, journeyForward, journeyOf } from '../../src/state/journey.js';

const chapter = (id, year, choices) => ({
  id,
  year,
  title: { key: `${id}.title` },
  prediction: { choices },
  anecdotes: [{ id: 'a' }, { id: 'b' }],
});

const CHOICES = [
  { id: 'pa', key: 'pa.key', hypothesis: 'a' },
  { id: 'pb', key: 'pb.key', hypothesis: 'b' },
  { id: 'unknown', key: 'unknown.key', hypothesis: null },
];

const snap = (overrides = {}) => ({
  stage: 'bench',
  hypothesis: null,
  prediction: null,
  tried: [],
  temperature: null,
  challenges: [],
  finished: false,
  ...overrides,
});

const done = (overrides = {}) => snap({ stage: 'explore', finished: true, ...overrides });

const progressOf = (chapterId, snapshot, others = {}) => ({
  version: 1,
  chapter: chapterId,
  snapshot,
  notebook: { found: [], seen: [] },
  others,
});

test('isJourneyEarned needs every chapter finished or at history', () => {
  const ids = ['ch01', 'ch02'];
  const noSnapshot = progressOf('ch01', snap({ finished: true }));
  assert.equal(isJourneyEarned(noSnapshot, ids), false);

  const unfinished = progressOf('ch01', snap({ finished: true }), { ch02: { snapshot: snap() } });
  assert.equal(isJourneyEarned(unfinished, ids), false);

  const finished = progressOf('ch01', snap({ finished: true }), { ch02: { snapshot: snap({ stage: 'history' }) } });
  assert.equal(isJourneyEarned(finished, ids), true);

  assert.equal(isJourneyEarned(finished, []), false);
});

test('journeyForward opens only for the last unfinished chapter', () => {
  const ids = ['ch01', 'ch02'];
  const almost = progressOf('ch01', snap({ stage: 'history' }), { ch02: { snapshot: snap() } });
  assert.equal(journeyForward(almost, ids, 'ch02'), JOURNEY);
  assert.equal(journeyForward(almost, ids, 'ch01'), null);

  const all = progressOf('ch01', snap({ stage: 'history' }), { ch02: { snapshot: snap({ stage: 'history' }) } });
  assert.equal(journeyForward(all, ids, 'ch01'), null);
  assert.equal(journeyForward(all, ids, 'ch02'), null);
  assert.equal(journeyForward(all, ids, 'ch09'), null);
});

test('journeyForward stays closed for a replay once the journey is earned', () => {
  const ids = ['ch01', 'ch02'];
  const open = progressOf('ch01', done(), { ch02: { snapshot: snap({ stage: 'explore' }) } });
  assert.equal(journeyForward(open, ids, 'ch02'), JOURNEY);
  const replay = progressOf('ch01', done(), { ch02: { snapshot: done() } });
  assert.equal(journeyForward(replay, ids, 'ch02'), null);
});

test('journeyOf summarises a mixed save', () => {
  const chapters = [
    chapter('ch01', 1900, CHOICES),
    chapter('ch02', 1913, CHOICES),
    chapter('ch03', 1926, CHOICES),
    chapter('ch04', 1927, CHOICES),
    chapter('ch05', 1930, CHOICES),
  ];
  const progress = progressOf('ch01', done({ hypothesis: 'b', prediction: 'pb', tried: ['a', 'a', 'c'] }), {
    ch02: { snapshot: done({ hypothesis: 'b', prediction: 'pa' }) },
    ch03: { snapshot: done({ hypothesis: 'a', prediction: 'unknown' }) },
    ch04: { snapshot: snap({ prediction: 1.25 }) },
    ch05: { snapshot: snap({ stage: 'hypotheses', finished: true, prediction: 'pb' }) },
  });
  progress.notebook = { found: ['ch01/a'], seen: [] };
  progress.others.ch02.notebook = { found: ['ch02/b', 'ch02/zz'], seen: [] };

  const journey = journeyOf(progress, chapters);
  assert.equal(journey.from, 1900);
  assert.equal(journey.to, 1930);
  assert.deepEqual(
    journey.rows.map((row) => row.prediction),
    [
      { kind: 'agrees', choiceKey: 'pb.key' },
      { kind: 'differs', choiceKey: 'pa.key' },
      { kind: 'unknown' },
      { kind: 'number', value: 1.25 },
      { kind: 'choice', choiceKey: 'pb.key' },
    ],
  );
  assert.deepEqual(journey.matched, { count: 1, total: 2 });
  assert.equal(journey.rows[0].discarded, 2);
  assert.equal(journey.rows[0].titleKey, 'ch01.title');
  assert.deepEqual(journey.rows.map((row) => row.pages), [1, 1, 0, 0, 0]);
  assert.deepEqual(journey.pages, { count: 2, total: 10 });
});

test('journeyOf leaves the progress unchanged', () => {
  const chapters = [chapter('ch01', 1900, CHOICES), chapter('ch02', 1913, CHOICES)];
  const progress = progressOf('ch01', done({ hypothesis: 'a', prediction: 'pa', tried: ['b'] }), {
    ch02: { snapshot: done({ hypothesis: 'b', prediction: 'pb' }), notebook: { found: ['ch02/a'], seen: [] } },
  });
  const before = structuredClone(progress);
  journeyOf(progress, chapters);
  assert.deepEqual(progress, before);
});
