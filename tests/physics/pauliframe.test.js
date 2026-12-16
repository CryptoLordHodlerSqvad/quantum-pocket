import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createStream } from '../../src/engine/rng.js';
import {
  createFrame,
  injectPauli,
  applyH,
  applyS,
  applyCnot,
  applyCz,
  measureFlipZ,
  frameToPauli,
} from '../../src/engine/pauliframe.js';
import { createState, applyGate, applyControlled } from '../../src/engine/statevector.js';
import { copyState } from '../../src/engine/qubit.js';
import { applyPauli } from '../../src/engine/measurement.js';
import { H, X, Z, phase, rotationY } from '../../src/engine/complex.js';

const SEED = 86;
const TOLERANCE = 1e-12;
const PAULIS = ['I', 'X', 'Y', 'Z'];
const CIRCUITS = 20;
const GATES_PER_CIRCUIT = 40;
const CIRCUIT_QUBITS = 5;
const KINDS = ['H', 'S', 'CNOT', 'CZ'];

const STATE_OPS = {
  H: (s, a) => applyGate(s, H, a),
  S: (s, a) => applyGate(s, phase(Math.PI / 2), a),
  CNOT: (s, a, b) => applyControlled(s, X, a, b),
  CZ: (s, a, b) => applyControlled(s, Z, a, b),
};

const FRAME_OPS = {
  H: applyH,
  S: applyS,
  CNOT: applyCnot,
  CZ: applyCz,
};

const GATE_CASES = [
  { kind: 'H', a: 0, b: 0 },
  { kind: 'S', a: 0, b: 0 },
  { kind: 'CNOT', a: 0, b: 1 },
  { kind: 'CNOT', a: 1, b: 0 },
  { kind: 'CZ', a: 0, b: 1 },
];

function drawer(stream) {
  let i = 0;
  return () => {
    const value = stream.at(i);
    i += 1;
    return value;
  };
}

function randomState(n, draw) {
  const state = createState(n);
  for (let q = 0; q < n; q += 1) {
    applyGate(state, rotationY(2 * Math.PI * draw()), q);
    applyGate(state, phase(2 * Math.PI * draw()), q);
  }
  return state;
}

function overlapSquared(a, b) {
  let re = 0;
  let im = 0;
  for (let k = 0; k < a.amps.length; k += 2) {
    re += a.amps[k] * b.amps[k] + a.amps[k + 1] * b.amps[k + 1];
    im += a.amps[k] * b.amps[k + 1] - a.amps[k + 1] * b.amps[k];
  }
  return re * re + im * im;
}

function assertSameUpToPhase(a, b) {
  assert.ok(Math.abs(1 - overlapSquared(a, b)) <= TOLERANCE);
}

function injectedFrame(n, paulis) {
  const frame = createFrame(n);
  paulis.forEach((p, q) => injectPauli(frame, q, p));
  return frame;
}

describe('Pauli frame conjugation', () => {
  test('each Clifford gate maps every 2-qubit Pauli like the state vector does', () => {
    const draw = drawer(createStream(SEED, 'physics'));
    for (const { kind, a, b } of GATE_CASES) {
      for (const p0 of PAULIS) {
        for (const p1 of PAULIS) {
          const psi = randomState(2, draw);
          const frame = injectedFrame(2, [p0, p1]);
          FRAME_OPS[kind](frame, a, b);
          const left = STATE_OPS[kind](applyPauli(copyState(psi), p0 + p1), a, b);
          const right = applyPauli(STATE_OPS[kind](copyState(psi), a, b), frameToPauli(frame));
          assertSameUpToPhase(left, right);
        }
      }
    }
  });

  test('random Clifford circuits on 5 qubits conjugate an injected Pauli like the state vector', () => {
    const stream = createStream(SEED, 'physics');
    const draw = drawer(stream);
    for (let c = 0; c < CIRCUITS; c += 1) {
      const psi = randomState(CIRCUIT_QUBITS, draw);
      const paulis = Array.from({ length: CIRCUIT_QUBITS }, () => PAULIS[Math.floor(draw() * 4)]);
      const frame = injectedFrame(CIRCUIT_QUBITS, paulis);
      let left = applyPauli(copyState(psi), paulis.join(''));
      let right = copyState(psi);
      for (let g = 0; g < GATES_PER_CIRCUIT; g += 1) {
        const kind = KINDS[Math.floor(draw() * KINDS.length)];
        const a = Math.floor(draw() * CIRCUIT_QUBITS);
        const b = (a + 1 + Math.floor(draw() * (CIRCUIT_QUBITS - 1))) % CIRCUIT_QUBITS;
        const isTwoQubit = kind === 'CNOT' || kind === 'CZ';
        STATE_OPS[kind](left, a, isTwoQubit ? b : a);
        STATE_OPS[kind](right, a, isTwoQubit ? b : a);
        FRAME_OPS[kind](frame, a, isTwoQubit ? b : a);
      }
      right = applyPauli(right, frameToPauli(frame));
      assertSameUpToPhase(left, right);
    }
  });
});

describe('Pauli frame measurements and validation', () => {
  test('an X error before CNOT 0->1 flips the Z outcome on both qubits', () => {
    const frame = injectedFrame(2, ['X', 'I']);
    applyCnot(frame, 0, 1);
    assert.equal(measureFlipZ(frame, 0), 1);
    assert.equal(measureFlipZ(frame, 1), 1);
  });

  test('a Z error before CNOT 0->1 flips no Z outcome', () => {
    const frame = injectedFrame(2, ['Z', 'I']);
    applyCnot(frame, 0, 1);
    assert.equal(measureFlipZ(frame, 0), 0);
    assert.equal(measureFlipZ(frame, 1), 0);
  });

  test('injectPauli rejects a character outside I, X, Y, Z', () => {
    assert.throws(() => injectPauli(createFrame(1), 0, 'W'), RangeError);
  });

  test('applyCnot rejects equal qubits', () => {
    assert.throws(() => applyCnot(createFrame(2), 1, 1), RangeError);
  });
});
