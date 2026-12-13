import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hintOf } from '../../src/game/bench-hint.js';

const misplaced = { key: 'bench.itsPlace', params: { slot: 'Sorgente' } };

test('a wrong place with an instrument in hand shows where that instrument goes', () => {
  assert.deepEqual(hintOf({ ready: false, selected: 'x', note: null, misplaced }), misplaced);
});

test('a picked instrument without a wrong place shows the place hint', () => {
  assert.deepEqual(hintOf({ ready: false, selected: 'x', note: null, misplaced: null }), { key: 'bench.hintPlace' });
});

test('a ready bench and an unsuitable answer still win over the misplaced hint', () => {
  assert.deepEqual(hintOf({ ready: true, selected: 'x', note: null, misplaced }), { key: 'bench.hintReady' });
  const answer = { key: 'bench.wrong' };
  assert.deepEqual(hintOf({ ready: false, selected: 'x', note: null, answer, misplaced }), answer);
});

test('the misplaced hint is ignored when nothing is picked', () => {
  const note = { key: 'bench.hintRemoved', params: { slot: 'S' } };
  assert.deepEqual(hintOf({ ready: false, selected: null, note, misplaced }), note);
  assert.deepEqual(hintOf({ ready: false, selected: null, note: null, misplaced }), { key: 'bench.hint' });
});

test('the bench view names the place of the instrument in hand on a wrong place', () => {
  const source = readFileSync(new URL('../../src/ui/chapter-bench.js', import.meta.url), 'utf8');
  assert.ok(source.includes("key: 'bench.itsPlace'"));
  assert.ok(source.includes('slotName(picked.slot)'));
});
