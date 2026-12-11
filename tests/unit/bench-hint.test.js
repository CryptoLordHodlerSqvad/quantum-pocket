import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hintOf } from '../../src/game/bench-hint.js';

test('a ready bench shows the ready hint before anything else', () => {
  assert.deepEqual(hintOf({ ready: true, selected: 'x', note: { key: 'n' } }), { key: 'bench.hintReady' });
});

test('a picked instrument shows the place hint before a note', () => {
  assert.deepEqual(hintOf({ ready: false, selected: 'x', note: { key: 'n' } }), { key: 'bench.hintPlace' });
});

test('a note is shown as it is when nothing is picked', () => {
  const note = { key: 'bench.hintRemoved', params: { slot: 'S' } };
  assert.deepEqual(hintOf({ ready: false, selected: null, note }), note);
});

test('the default hint has no params', () => {
  assert.deepEqual(hintOf({ ready: false, selected: null, note: null }), { key: 'bench.hint' });
});
