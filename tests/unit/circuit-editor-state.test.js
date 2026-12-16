import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyCircuit, gateAt } from '../../src/game/circuit.js';
import {
  circuitOf, effectKey, effectPiece, hintKey, isLit, startEditor,
  tapBundle, tapCell, tapMove, tapPiece, tapRedo, tapRemove, tapUndo,
} from '../../src/game/circuit-editor-state.js';

const fresh = (qubits, params) => startEditor(emptyCircuit(qubits), params);

function withH(qubits = 3, row = 0, col = 1) {
  return tapCell(tapPiece(fresh(qubits), 'H'), row, col);
}

test('tapping the same piece twice clears the hand', () => {
  const s1 = tapPiece(fresh(3), 'H');
  assert.equal(s1.hand, 'H');
  assert.equal(tapPiece(s1, 'H').hand, null);
});

test('H placed at (0,1) keeps the hand and reports placed', () => {
  const s = withH();
  assert.equal(gateAt(circuitOf(s), 0, 1).piece, 'H');
  assert.equal(s.hand, 'H');
  assert.equal(s.effect, 'placed');
});

test('H on an occupied cell is invalid and leaves the circuit object unchanged', () => {
  const s = withH();
  const again = tapCell(s, 0, 1);
  assert.equal(again.effect, 'invalid');
  assert.equal(circuitOf(again), circuitOf(s));
});

test('CNOT on 3 qubits becomes pending, then the pending rules apply', () => {
  const p = tapCell(tapPiece(fresh(3), 'CNOT'), 0, 0);
  assert.deepEqual(p.pending, { piece: 'CNOT', row: 0, control: 0 });
  assert.equal(p.effect, null);
  assert.equal(tapCell(p, 0, 0).effect, 'invalid');
  assert.deepEqual(tapCell(p, 0, 0).pending, p.pending);
  assert.equal(tapCell(p, 1, 2).effect, 'invalid');
  assert.deepEqual(tapCell(p, 1, 2).pending, p.pending);
  const placed = tapCell(p, 0, 2);
  assert.deepEqual(gateAt(circuitOf(placed), 0, 0).cols, [0, 2]);
  assert.equal(placed.pending, null);
  assert.equal(placed.hand, 'CNOT');
  assert.equal(placed.effect, 'placed');
});

test('CNOT on 2 qubits is placed at once through autoTarget', () => {
  const s = tapCell(tapPiece(fresh(2), 'CNOT'), 0, 0);
  assert.equal(s.pending, null);
  assert.deepEqual(gateAt(circuitOf(s), 0, 0).cols, [0, 1]);
  assert.equal(s.effect, 'placed');
});

test('grover with param places across the rest of the row', () => {
  const s = tapCell(tapPiece(fresh(3, { grover: 1 }), 'grover'), 2, 0);
  const gate = gateAt(circuitOf(s), 2, 0);
  assert.deepEqual(gate.cols, [0, 1, 2]);
  assert.equal(gate.param, 1);
  assert.equal(s.effect, 'placed');
});

test('grover too narrow at the last column is invalid', () => {
  const s = tapCell(tapPiece(fresh(3, { grover: 1 }), 'grover'), 2, 2);
  assert.equal(s.effect, 'invalid');
  assert.equal(circuitOf(s).gates.length, 0);
});

test('selection toggles on the gate and clears on empty cells', () => {
  const base = withH();
  const sel = tapCell(tapPiece(base, 'H'), 0, 1);
  assert.deepEqual(sel.selected, { row: 0, col: 1 });
  assert.equal(tapCell(sel, 0, 1).selected, null);
  assert.equal(tapCell(sel, 1, 1).selected, null);
});

test('remove clears the selected gate and reports removed', () => {
  const sel = tapCell(tapPiece(withH(), 'H'), 0, 1);
  const s = tapRemove(sel);
  assert.equal(circuitOf(s).gates.length, 0);
  assert.equal(s.selected, null);
  assert.equal(s.effect, 'removed');
  assert.equal(effectPiece(s, sel), 'H');
  assert.equal(tapRemove(s), s);
});

test('move carries the gate to a free cell and reports moved', () => {
  const sel = tapCell(tapPiece(withH(3, 0, 0), 'H'), 0, 0);
  const m = tapMove(sel);
  assert.deepEqual(m.moving, { row: 0, col: 0 });
  assert.equal(m.selected, null);
  const s = tapCell(m, 1, 2);
  assert.equal(gateAt(circuitOf(s), 1, 2).piece, 'H');
  assert.equal(gateAt(circuitOf(s), 0, 0), null);
  assert.equal(s.moving, null);
  assert.equal(s.effect, 'moved');
  assert.equal(effectPiece(s, m), 'H');
});

test('move onto an occupied cell is invalid and keeps moving', () => {
  const x = tapCell(tapPiece(withH(3, 0, 0), 'X'), 0, 1);
  const m = tapMove(tapCell(tapPiece(x, 'X'), 0, 0));
  const s = tapCell(m, 0, 1);
  assert.equal(s.effect, 'invalid');
  assert.deepEqual(s.moving, { row: 0, col: 0 });
});

test('tapMove without selection returns the same object', () => {
  const s = fresh(3);
  assert.equal(tapMove(s), s);
});

test('undo and redo report their effects and clear the tools', () => {
  const placed = withH();
  const undone = tapUndo(placed);
  assert.equal(circuitOf(undone).gates.length, 0);
  assert.equal(undone.effect, 'undone');
  assert.equal(undone.hand, null);
  const redone = tapRedo(undone);
  assert.equal(circuitOf(redone).gates.length, 1);
  assert.equal(redone.effect, 'redone');
});

test('undo and redo without history return the same object', () => {
  const s = fresh(3);
  assert.equal(tapUndo(s), s);
  assert.equal(tapRedo(s), s);
});

test('tapBundle opens a bundle, closes it on a second tap and ignores singles', () => {
  const s = fresh(8);
  const open = tapBundle(s, 4);
  assert.equal(open.bundle, 4);
  assert.equal(tapBundle(open, 4).bundle, null);
  assert.equal(tapBundle(s, 0), s);
});

test('isLit follows hand, pending row and moving', () => {
  const hand = tapPiece(fresh(3), 'H');
  assert.equal(isLit(hand, 0, 0), true);
  assert.equal(isLit(withH(3, 0, 0), 0, 0), false);

  const pending = tapCell(tapPiece(fresh(3), 'CNOT'), 0, 0);
  assert.equal(isLit(pending, 0, 1), true);
  assert.equal(isLit(pending, 0, 0), false);
  assert.equal(isLit(pending, 1, 1), false);

  const moving = tapMove(tapCell(tapPiece(withH(3, 0, 0), 'H'), 0, 0));
  assert.equal(isLit(moving, 1, 1), true);
  assert.equal(isLit(moving, 0, 0), false);
});

test('hintKey names the hint for every state', () => {
  const idle = fresh(3);
  const hand = tapPiece(idle, 'H');
  const pending = tapCell(tapPiece(idle, 'CNOT'), 0, 0);
  const selected = tapCell(tapPiece(withH(), 'H'), 0, 1);
  const moving = tapMove(selected);
  assert.equal(hintKey(idle), 'circuit.hint');
  assert.equal(hintKey(hand), 'circuit.hintPlace');
  assert.equal(hintKey(pending), 'circuit.hintTarget');
  assert.equal(hintKey(selected), 'circuit.hintSelected');
  assert.equal(hintKey(moving), 'circuit.hintMove');
});

test('effectKey maps every effect and hides invalid', () => {
  const base = { ...fresh(3), effect: null };
  assert.equal(effectKey(base), null);
  assert.equal(effectKey({ ...base, effect: 'invalid' }), null);
  for (const effect of ['placed', 'removed', 'moved', 'undone', 'redone']) {
    assert.equal(effectKey({ ...base, effect }), `circuit.${effect}`);
  }
});

test('effectPiece names the placed piece from hand or pending', () => {
  const hand = tapPiece(fresh(3), 'H');
  assert.equal(effectPiece(tapCell(hand, 0, 1), hand), 'H');
  const pending = tapCell(tapPiece(fresh(3), 'CNOT'), 0, 0);
  assert.equal(effectPiece(tapCell(pending, 0, 2), pending), 'CNOT');
  assert.equal(effectPiece(fresh(3), fresh(3)), null);
});

test('every returned state is frozen', () => {
  const states = [
    fresh(3), tapPiece(fresh(3), 'H'), withH(), tapCell(withH(), 0, 1),
    tapCell(tapPiece(fresh(3), 'CNOT'), 0, 0), tapRemove(tapCell(tapPiece(withH(), 'H'), 0, 1)),
    tapUndo(withH()), tapBundle(fresh(8), 4),
  ];
  for (const s of states) {
    assert.equal(Object.isFrozen(s), true);
    assert.equal(Object.isFrozen(s.history), true);
  }
});
