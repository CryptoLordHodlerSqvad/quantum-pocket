import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyCircuit, place } from '../../src/game/circuit.js';
import {
  HISTORY_LIMIT, startHistory, commit, undo, redo, canUndo, canRedo,
} from '../../src/game/circuit-history.js';

const step = (circuit, row) => place(circuit, { piece: 'H', row, cols: [0] });

test('commit, undo and redo walk the states in order', () => {
  const a = emptyCircuit(2);
  const b = step(a, 0);
  const c = step(b, 1);
  let h = startHistory(a);
  h = commit(commit(h, b), c);
  assert.equal(h.present, c);
  h = undo(h);
  assert.equal(h.present, b);
  h = undo(h);
  assert.equal(h.present, a);
  h = redo(redo(h));
  assert.equal(h.present, c);
  assert.equal(canRedo(h), false);
  assert.equal(canUndo(h), true);
});

test('commit after undo clears the redo stack', () => {
  const a = emptyCircuit(2);
  const b = step(a, 0);
  const c = step(a, 1);
  let h = commit(startHistory(a), b);
  h = undo(h);
  h = commit(h, c);
  assert.equal(canRedo(h), false);
  assert.equal(redo(h), h);
  assert.equal(h.present, c);
});

test('commit of the same circuit is a no-op', () => {
  const start = emptyCircuit(2);
  const h = startHistory(start);
  assert.equal(commit(h, start), h);
  const same = startHistory(step(emptyCircuit(2), 0));
  assert.equal(commit(same, same.present), same);
});

test('undo at the start and redo at the end return the same object', () => {
  const h = startHistory(emptyCircuit(3));
  assert.equal(undo(h), h);
  assert.equal(redo(h), h);
});

test('150 commits keep only the last HISTORY_LIMIT past states', () => {
  let h = startHistory(emptyCircuit(1));
  const states = [h.present];
  for (let i = 0; i < 150; i++) {
    const next = { qubits: 1, gates: [], step: i };
    h = commit(h, next);
    states.push(next);
  }
  assert.equal(HISTORY_LIMIT, 100);
  assert.equal(h.past.length, 100);
  assert.equal(h.past[0], states[50]);
  assert.equal(h.past[99], states[149]);
  assert.equal(Object.isFrozen(h), true);
  assert.equal(Object.isFrozen(h.past), true);
});
