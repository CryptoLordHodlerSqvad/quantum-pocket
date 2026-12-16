import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { expandGate } from '../../src/game/circuit-blocks.js';
import { runOps } from '../../src/game/circuit-compile.js';
import { emptyCircuit, place } from '../../src/game/circuit.js';
import { columnGroups, openBundle } from '../../src/game/circuit-view.js';
import { parseCircuit, serializeCircuit } from '../../src/game/circuit-serial.js';
import { createState } from '../../src/engine/statevector.js';

const SINGLE_PIECES = ['H', 'X', 'Y', 'Z', 'S', 'T'];

function fullHCircuit(size) {
  let circuit = emptyCircuit(size);
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      circuit = place(circuit, { piece: 'H', row, cols: [col] });
    }
  }
  return circuit;
}

describe('serial round trip at the largest circuit', () => {
  test('12 x 12 H circuit parses back deep-equal', () => {
    const circuit = fullHCircuit(12);
    assert.equal(circuit.gates.length, 144);
    assert.deepStrictEqual(parseCircuit(serializeCircuit(circuit)), circuit);
  });
});

describe('runOps rejects names that are not fixed gates', () => {
  test('constructor throws RangeError', () => {
    const ops = [{ op: 'gate', gate: 'constructor', target: 0 }];
    assert.throws(() => runOps(createState(1), ops), RangeError);
  });

  test('toString throws RangeError', () => {
    const ops = [{ op: 'gate', gate: 'toString', target: 0 }];
    assert.throws(() => runOps(createState(1), ops), RangeError);
  });
});

describe('openBundle bounds', () => {
  const groups = columnGroups(8);

  test('out-of-range and non-integer indices return null', () => {
    assert.equal(openBundle(groups, null, 5), null);
    assert.equal(openBundle(groups, null, -1), null);
    assert.equal(openBundle(groups, null, 1.5), null);
  });

  test('a valid bundle index is returned', () => {
    assert.equal(openBundle(groups, null, 4), 4);
  });
});

describe('expandGate for single-qubit pieces', () => {
  test('each single piece expands to one gate op with that gate', () => {
    for (const piece of SINGLE_PIECES) {
      assert.deepStrictEqual([...expandGate({ piece, row: 0, cols: [3] })], [{ op: 'gate', gate: piece, target: 3 }]);
    }
  });
});
