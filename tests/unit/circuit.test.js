import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyCircuit, gateCells, isValidGate, gateAt, place, remove, move, freeColumns, autoTarget,
} from '../../src/game/circuit.js';
import { MAX_VISIBLE, columnGroups, openBundle } from '../../src/game/circuit-view.js';

const gate = (piece, row, cols, param) => (param === undefined ? { piece, row, cols } : { piece, row, cols, param });

test('emptyCircuit accepts 1..12 qubits and rejects the rest', () => {
  assert.deepEqual(emptyCircuit(3), { qubits: 3, gates: [] });
  assert.equal(Object.isFrozen(emptyCircuit(3)), true);
  for (const bad of [0, 13, 2.5, '3', null]) {
    assert.throws(() => emptyCircuit(bad), RangeError);
  }
});

test('gateCells lists row and column of each cell', () => {
  assert.deepEqual(gateCells({ piece: 'CNOT', row: 2, cols: [0, 3] }), [[2, 0], [2, 3]]);
});

test('place H then the same cell again keeps the first gate', () => {
  const c1 = place(emptyCircuit(2), gate('H', 0, [0]));
  assert.equal(c1.gates.length, 1);
  assert.equal(place(c1, gate('X', 0, [0])), c1);
});

test('CNOT with control equal to target is rejected', () => {
  const c = emptyCircuit(2);
  assert.equal(place(c, gate('CNOT', 0, [1, 1])), c);
});

test('block with gaps is rejected', () => {
  const c = emptyCircuit(4);
  assert.equal(place(c, gate('grover', 0, [0, 2, 3], 1)), c);
});

test('row 12 and column equal to qubits are rejected', () => {
  const c = emptyCircuit(3);
  assert.equal(place(c, gate('H', 12, [0])), c);
  assert.equal(place(c, gate('H', 0, [3])), c);
});

test('grover without parameter is rejected', () => {
  const c = emptyCircuit(4);
  assert.equal(place(c, gate('grover', 0, [0, 1])), c);
});

test('placed gate keeps only piece, row, cols and param', () => {
  const c = place(emptyCircuit(4), { piece: 'grover', row: 1, cols: [0, 1], param: 1, evil: true });
  assert.deepEqual(c.gates[0], { piece: 'grover', row: 1, cols: [0, 1], param: 1 });
});

test('remove of an empty cell returns the same object', () => {
  const c = emptyCircuit(2);
  assert.equal(remove(c, 0, 0), c);
});

test('move H from (0,1) to (2,3)', () => {
  const c = place(emptyCircuit(4), gate('H', 0, [1]));
  const moved = move(c, 0, 1, 2, 3);
  assert.deepEqual(moved.gates, [{ piece: 'H', row: 2, cols: [3] }]);
});

test('move of a CNOT shifts every column by the same offset', () => {
  const c = place(emptyCircuit(4), gate('CNOT', 0, [0, 2]));
  const moved = move(c, 0, 0, 1, 1);
  assert.deepEqual(moved.gates, [{ piece: 'CNOT', row: 1, cols: [1, 3] }]);
});

test('move onto a taken cell returns the same object', () => {
  const c = place(place(emptyCircuit(3), gate('H', 0, [0])), gate('X', 1, [1]));
  assert.equal(move(c, 0, 0, 1, 1), c);
});

test('move of a 4-wide block one column right inside 4 qubits returns the same object', () => {
  const c = place(emptyCircuit(4), gate('qft', 0, [0, 1, 2, 3]));
  assert.equal(move(c, 0, 0, 0, 1), c);
});

test('autoTarget in a 2-qubit row with control 0 is 1', () => {
  assert.equal(autoTarget(emptyCircuit(2), 0, 0), 1);
});

test('autoTarget in an empty 3-qubit row is null', () => {
  assert.equal(autoTarget(emptyCircuit(3), 0, 0), null);
});

test('autoTarget with one other column taken is the last free one', () => {
  const c = place(emptyCircuit(3), gate('H', 0, [1]));
  assert.equal(autoTarget(c, 0, 0), 2);
  assert.deepEqual(freeColumns(c, 0), [0, 2]);
});

test('gates stay sorted by row then first column', () => {
  let c = place(emptyCircuit(4), gate('H', 2, [0]));
  c = place(c, gate('X', 0, [3]));
  c = place(c, gate('Y', 0, [1]));
  assert.deepEqual(c.gates.map((g) => [g.row, g.cols[0]]), [[0, 1], [0, 3], [2, 0]]);
});

test('every returned circuit and its gates are frozen', () => {
  const c = place(emptyCircuit(3), gate('CNOT', 0, [0, 1]));
  for (const value of [c, c.gates, c.gates[0], c.gates[0].cols, remove(c, 0, 0)]) {
    assert.equal(Object.isFrozen(value), true);
  }
  assert.equal(isValidGate(c, c.gates[0]), true);
  assert.equal(gateAt(c, 0, 1), c.gates[0]);
});

test('columnGroups matches the expected layouts', () => {
  const cols = (n) => columnGroups(n).map((g) => g.cols);
  assert.deepEqual(cols(1), [[0]]);
  assert.deepEqual(cols(5), [[0], [1], [2], [3], [4]]);
  assert.deepEqual(cols(6), [[0], [1], [2], [3], [4, 5]]);
  assert.deepEqual(cols(8), [[0], [1], [2], [3], [4, 5, 6, 7]]);
  assert.deepEqual(cols(9), [[0], [1], [2], [3, 4, 5, 6], [7, 8]]);
  assert.deepEqual(cols(12), [[0], [1], [2, 3, 4, 5], [6, 7, 8, 9], [10, 11]]);
});

test('columnGroups keeps at most 5 groups and every column once for 1..12 qubits', () => {
  for (let n = 1; n <= 12; n++) {
    const groups = columnGroups(n);
    assert.ok(groups.length <= MAX_VISIBLE, `qubits ${n}`);
    assert.deepEqual(groups.flatMap((g) => g.cols), Array.from({ length: n }, (_, i) => i), `qubits ${n}`);
    assert.equal(Object.isFrozen(groups), true);
  }
});

test('openBundle opens, closes on the second tap, ignores single columns and switches', () => {
  const groups = columnGroups(9);
  assert.equal(openBundle(groups, null, 3), 3);
  assert.equal(openBundle(groups, 3, 3), null);
  assert.equal(openBundle(groups, null, 0), null);
  assert.equal(openBundle(groups, 3, 4), 4);
});
