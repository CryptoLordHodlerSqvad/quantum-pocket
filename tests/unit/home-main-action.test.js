import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mainActionOf } from '../../src/ui/home.js';

const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const ch01 = { id: 'ch01', chapter: { year: 1900 } };
const ch02 = { id: 'ch02', chapter: { year: 1905 } };

test('main action names no chapter when only one is playable', () => {
  const action = mainActionOf({ t, playable: [ch01], snapshot: null, id: 'ch01' });
  assert.deepEqual(action, { id: 'ch01', label: 'action.start{}' });
});

test('main action names the chapter year when two are playable', () => {
  const action = mainActionOf({ t, playable: [ch01, ch02], snapshot: null, id: 'ch01' });
  assert.deepEqual(action, {
    id: 'ch01',
    label: t('action.chapter', { params: { action: 'action.start{}', year: '1900' } }),
  });
});

test('main action resumes the saved chapter in progress', () => {
  const action = mainActionOf({ t, playable: [ch01, ch02], snapshot: { stage: 'bench' }, id: 'ch01' });
  assert.equal(action.id, 'ch01');
  assert.equal(action.label, t('action.chapter', { params: { action: 'action.resume{}', year: '1900' } }));
});

test('main action moves to the next chapter when the saved one is finished', () => {
  const action = mainActionOf({ t, playable: [ch01, ch02], snapshot: { stage: 'history' }, id: 'ch01' });
  assert.equal(action.id, 'ch02');
  assert.equal(action.label, t('action.chapter', { params: { action: 'action.start{}', year: '1905' } }));
});

test('main action goes back to the first chapter when the next one is picked', () => {
  const action = mainActionOf({ t, playable: [ch01, ch02], snapshot: { stage: 'history' }, id: 'ch02' });
  assert.equal(action.id, 'ch01');
  assert.equal(action.label, t('action.chapter', { params: { action: 'action.start{}', year: '1900' } }));
});
