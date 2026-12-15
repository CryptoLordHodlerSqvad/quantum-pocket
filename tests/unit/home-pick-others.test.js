import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickChapter } from '../../src/ui/timeline.js';
import { mainActionOf } from '../../src/ui/home.js';

const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const ch01 = { id: 'ch01', chapter: { year: 1900 } };
const ch02 = { id: 'ch02', chapter: { year: 1905 } };
const ch03 = { id: 'ch03', chapter: { year: 1911 } };
const ch04 = { id: 'ch04', chapter: { year: 1913 } };
const playable = [ch01, ch02, ch03, ch04];
const DONE = { stage: 'explore', finished: true };
const MID = { stage: 'bench' };

test('pick skips finished chapters saved in others', () => {
  const others = { ch01: { snapshot: DONE }, ch02: { snapshot: DONE } };
  assert.equal(pickChapter(playable, DONE, 'ch03', others).id, 'ch04');
});

test('main action starts the first unfinished chapter saved in others', () => {
  const others = { ch01: { snapshot: DONE }, ch02: { snapshot: DONE } };
  const action = mainActionOf({ t, playable, snapshot: DONE, id: 'ch03', others });
  assert.equal(action.id, 'ch04');
  assert.equal(action.label, t('action.chapter', { params: { action: 'action.start{}', year: '1913' } }));
});

test('main action resumes an unfinished chapter saved in others', () => {
  const others = { ch02: { snapshot: MID } };
  const action = mainActionOf({ t, playable: [ch01, ch02], snapshot: DONE, id: 'ch01', others });
  assert.equal(pickChapter([ch01, ch02], DONE, 'ch01', others).id, 'ch02');
  assert.equal(action.id, 'ch02');
  assert.equal(action.label, t('action.chapter', { params: { action: 'action.resume{}', year: '1905' } }));
});

test('pick keeps the last played chapter while it is unfinished', () => {
  const others = { ch02: { snapshot: MID } };
  assert.equal(pickChapter(playable, MID, 'ch04', others).id, 'ch04');
});

test('pick falls back to the last played chapter when all are finished', () => {
  const others = { ch01: { snapshot: DONE }, ch03: { snapshot: DONE }, ch04: { snapshot: DONE } };
  const action = mainActionOf({ t, playable, snapshot: DONE, id: 'ch02', others });
  assert.equal(action.id, 'ch02');
  assert.equal(action.label, t('action.chapter', { params: { action: 'action.explore{}', year: '1905' } }));
});

test('pick and main action are null without playable chapters', () => {
  assert.equal(pickChapter([], null, undefined), null);
  assert.equal(mainActionOf({ t, playable: [], snapshot: null, id: undefined }), null);
});
