import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as sv from '../../src/engine/statevector.js';
import { applyPermutation, applySwap } from '../../src/engine/gates.js';
import { H, X, Z, rotationY } from '../../src/engine/complex.js';
import { createStream } from '../../src/engine/rng.js';

const TOLERANCE = 1e-12;
const SEED = 4;

function basisState(n, index) {
  const s = sv.createState(n);
  s.amps[0] = 0;
  s.amps[2 * index] = 1;
  return s;
}

function randomState(n, seed) {
  const angles = createStream(seed, 'physics');
  const s = sv.createState(n);
  for (let q = 0; q < n; q += 1) {
    sv.applyGate(s, rotationY(angles.at(q) * 2 * Math.PI), q);
    sv.applyGate(s, H, q);
  }
  return s;
}

function assertAmpsClose(actual, expected) {
  assert.equal(actual.length, expected.length);
  expected.forEach((v, k) => assert.ok(Math.abs(actual[k] - v) <= TOLERANCE, `amp ${k}`));
}

describe('SWAP', () => {
  test('SWAP of |01> gives |10> with probability 1', () => {
    const s = applySwap(basisState(2, 1), 0, 1);
    const probs = sv.basisProbabilities(s);
    assert.ok(Math.abs(probs[2] - 1) <= TOLERANCE);
    assert.ok(Math.abs(probs[1]) <= TOLERANCE);
  });

  test('SWAP on (0, 2) moves qubit 0 amplitudes to qubit 2', () => {
    const moved = sv.applyGate(sv.createState(3), rotationY(0.7), 0);
    applySwap(moved, 0, 2);
    const direct = sv.applyGate(sv.createState(3), rotationY(0.7), 2);
    assertAmpsClose(moved.amps, direct.amps);
  });

  test('SWAP twice is the identity on a random state', () => {
    const s = randomState(3, SEED);
    const before = Float64Array.from(s.amps);
    applySwap(applySwap(s, 0, 2), 2, 0);
    assertAmpsClose(s.amps, before);
  });

  test('SWAP rejects equal and out-of-range qubits', () => {
    assert.throws(() => applySwap(sv.createState(2), 1, 1), RangeError);
    assert.throws(() => applySwap(sv.createState(2), 0, 2), RangeError);
  });
});

describe('controlled gates from applyControlled', () => {
  test('CNOT flips the target only when the control is 1', () => {
    const cases = [
      [0, 0],
      [1, 3],
      [2, 2],
      [3, 1],
    ];
    cases.forEach(([from, to]) => {
      const s = sv.applyControlled(basisState(2, from), X, 0, 1);
      assert.ok(Math.abs(sv.basisProbabilities(s)[to] - 1) <= TOLERANCE, `from ${from}`);
    });
  });

  test('CZ on |11> gives amplitude -1 and leaves the other basis states alone', () => {
    const minus = sv.applyControlled(basisState(2, 3), Z, 0, 1);
    assert.ok(Math.abs(minus.amps[6] + 1) <= TOLERANCE);
    const plus = sv.applyControlled(basisState(2, 2), Z, 0, 1);
    assert.ok(Math.abs(plus.amps[4] - 1) <= TOLERANCE);
  });
});

describe('basis permutations', () => {
  test('x -> x XOR 5 maps |0> to |5>', () => {
    const s = applyPermutation(sv.createState(3), (x) => x ^ 5);
    assert.ok(Math.abs(sv.basisProbabilities(s)[5] - 1) <= TOLERANCE);
  });

  test('x -> (x + 1) mod 8 three times on H^3|0> keeps probabilities 1/8 and norm 1', () => {
    const s = sv.createState(3);
    for (let q = 0; q < 3; q += 1) sv.applyGate(s, H, q);
    const inc = (x) => (x + 1) % 8;
    for (let k = 0; k < 3; k += 1) applyPermutation(s, inc);
    sv.basisProbabilities(s).forEach((p) => assert.ok(Math.abs(p - 1 / 8) <= TOLERANCE));
    assert.ok(Math.abs(sv.norm(s) - 1) <= TOLERANCE);
  });

  test('a non-bijective perm and an out-of-range image throw and leave amplitudes unchanged', () => {
    const s = randomState(2, SEED);
    const before = Float64Array.from(s.amps);
    assert.throws(() => applyPermutation(s, () => 0), RangeError);
    assert.throws(() => applyPermutation(s, (x) => x + 1), RangeError);
    assertAmpsClose(s.amps, before);
  });
});

describe('state memory formula', () => {
  test('stateMemory reports bytes and whether only the formula is shown', () => {
    assert.deepEqual(sv.stateMemory(12), { bytes: 65536, formula: false });
    assert.equal(sv.stateMemory(16).bytes, 1048576);
    assert.equal(sv.stateMemory(16).formula, false);
    assert.deepEqual(sv.stateMemory(17), { bytes: 2097152, formula: true });
    assert.equal(sv.stateMemory(40).formula, true);
  });

  test('stateMemory rejects non-positive and non-integer n', () => {
    assert.throws(() => sv.stateMemory(0), RangeError);
    assert.throws(() => sv.stateMemory(1.5), RangeError);
  });

  test('createState(17) throws RangeError and the limits are 12 and 16', () => {
    assert.throws(() => sv.createState(17), RangeError);
    assert.equal(sv.GAME_MAX_QUBITS, 12);
    assert.equal(sv.MAX_QUBITS, 16);
  });
});
