import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { blockView, expandGate } from '../../src/game/circuit-blocks.js';
import { compile, runOps } from '../../src/game/circuit-compile.js';
import { emptyCircuit, place } from '../../src/game/circuit.js';
import { X } from '../../src/engine/complex.js';
import { applyGate, basisProbabilities, createState } from '../../src/engine/statevector.js';

const FLOAT_TOLERANCE = 1e-12;
const near = (actual, expected) => Math.abs(actual - expected) <= FLOAT_TOLERANCE;
const circuitWith = (qubits, gates) => gates.reduce(place, emptyCircuit(qubits));
const qftGate = { piece: 'qft', row: 0, cols: [0, 1, 2] };
const groverGate = { piece: 'grover', row: 0, cols: [0, 1, 2], param: 1 };

describe('blockView: a block is closed below the researcher depth', () => {
  test('explorer and enthusiast see a closed block', () => {
    for (const depth of ['explorer', 'enthusiast']) {
      assert.deepStrictEqual(blockView(qftGate, depth), { closed: true });
    }
  });

  test('researcher sees the read-only ops of the block', () => {
    assert.deepStrictEqual(blockView(groverGate, 'researcher'), {
      closed: false,
      readOnly: true,
      ops: expandGate(groverGate),
    });
  });

  test('a single gate has no block view, and an unknown depth has none either', () => {
    assert.equal(blockView({ piece: 'H', row: 0, cols: [0] }, 'researcher'), null);
    assert.equal(blockView(qftGate, 'x'), null);
  });
});

describe('compile: gates expand in circuit order', () => {
  test('H then CNOT gives a gate op and a controlled X op', () => {
    const circuit = circuitWith(2, [
      { piece: 'H', row: 0, cols: [0] },
      { piece: 'CNOT', row: 1, cols: [0, 1] },
    ]);
    assert.deepStrictEqual(compile(circuit), [
      { op: 'gate', gate: 'H', target: 0 },
      { op: 'controlled', gate: 'X', control: 0, target: 1 },
    ]);
  });

  test('ops survive a JSON round trip, as a worker message', () => {
    const ops = compile(circuitWith(3, [qftGate, groverGate]));
    assert.deepStrictEqual(JSON.parse(JSON.stringify(ops)), [...ops]);
  });
});

describe('runOps: the engine runs the compiled ops', () => {
  test('Bell pair gives 0.5 on 00 and on 11', () => {
    const circuit = circuitWith(2, [
      { piece: 'H', row: 0, cols: [0] },
      { piece: 'CNOT', row: 1, cols: [0, 1] },
    ]);
    const probs = basisProbabilities(runOps(createState(2), compile(circuit)));
    assert.ok(near(probs[0], 0.5));
    assert.ok(near(probs[1], 0));
    assert.ok(near(probs[2], 0));
    assert.ok(near(probs[3], 0.5));
  });

  test('modexp15 with a = 7 maps y = 1 to 7 from x = 1, and to 4 from x = 2', () => {
    const modexp = expandGate({ piece: 'modexp15', row: 0, cols: [0, 1, 2, 3, 4, 5, 6, 7], param: 7 });
    const run = (xBit) => {
      const state = createState(8);
      applyGate(state, X, xBit);
      applyGate(state, X, 4);
      return basisProbabilities(runOps(state, modexp));
    };
    const fromOne = run(0);
    const fromTwo = run(1);
    assert.ok(near(fromOne[1 + 7 * 16], 1));
    assert.ok(near(fromTwo[2 + 4 * 16], 1));
  });
});
