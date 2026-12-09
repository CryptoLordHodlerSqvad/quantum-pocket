import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as sv from '../../src/engine/statevector.js';
import { H, X, Z, phase, rotationY } from '../../src/engine/complex.js';
import { createStream } from '../../src/engine/rng.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const Q = golden.qubit;

const TOLERANCE = 1e-12;
const SEED = 4;
const RANDOM_GATES = 200;
const RANDOM_QUBITS = 5;
const CONTROL_EVERY = 3;

describe('single-qubit gates', () => {
  test('H then H on qubit 0 gives back |0>', () => {
    const s = sv.createState(1);
    sv.applyGate(s, H, 0);
    sv.applyGate(s, H, 0);
    assert.ok(Math.abs(s.amps[0] - 1) <= TOLERANCE);
    assert.ok(Math.abs(s.amps[1]) <= TOLERANCE);
    assert.ok(Math.abs(s.amps[2]) <= TOLERANCE);
    assert.ok(Math.abs(s.amps[3]) <= TOLERANCE);
  });

  test('X on qubit 1 of two qubits gives basis index 2 with probability 1', () => {
    const s = sv.applyGate(sv.createState(2), X, 1);
    const probs = sv.basisProbabilities(s);
    assert.ok(Math.abs(probs[2] - 1) <= TOLERANCE);
    assert.ok(Math.abs(probs[0]) <= TOLERANCE);
    assert.ok(Math.abs(probs[1]) <= TOLERANCE);
    assert.ok(Math.abs(probs[3]) <= TOLERANCE);
  });

  test('Z on |+> then H gives |1> with probability 1', () => {
    const s = sv.applyGate(sv.createState(1), H, 0);
    sv.applyGate(s, Z, 0);
    sv.applyGate(s, H, 0);
    assert.ok(Math.abs(sv.probability(s, 0, 1) - 1) <= TOLERANCE);
  });

  test('phase(pi) equals Z', () => {
    const viaZ = sv.applyGate(sv.applyGate(sv.createState(1), H, 0), Z, 0);
    const viaPhase = sv.applyGate(sv.applyGate(sv.createState(1), H, 0), phase(Math.PI), 0);
    for (let k = 0; k < 4; k += 1) assert.ok(Math.abs(viaZ.amps[k] - viaPhase.amps[k]) <= TOLERANCE);
  });
});

describe('entanglement', () => {
  test('GHZ on three qubits: P(000) = P(111) = 1/2', () => {
    const s = sv.createState(3);
    sv.applyGate(s, H, 0);
    sv.applyControlled(s, X, 0, 1);
    sv.applyControlled(s, X, 1, 2);
    const probs = sv.basisProbabilities(s);
    for (let i = 0; i < probs.length; i += 1) {
      const expected = i === 0 || i === 7 ? Q.ghz_three_qubits.value : 0;
      assert.ok(Math.abs(probs[i] - expected) <= Q.ghz_three_qubits.tolerance.absolute, `index ${i}`);
    }
  });

  test('controlled gate does nothing when the control is 0', () => {
    const s = sv.applyControlled(sv.createState(2), X, 0, 1);
    assert.ok(Math.abs(sv.probability(s, 0, 0) - 1) <= TOLERANCE);
  });
});

describe('norm', () => {
  test('stays 1 after 200 random gates on five qubits', () => {
    const angles = createStream(SEED, 'physics');
    const s = sv.createState(RANDOM_QUBITS);
    for (let k = 0; k < RANDOM_GATES; k += 1) {
      const target = k % RANDOM_QUBITS;
      const [phi, theta, psi] = [0, 1, 2].map((j) => angles.at(3 * k + j) * 2 * Math.PI);
      const apply = (gate) => {
        if (k % CONTROL_EVERY === 2) {
          sv.applyControlled(s, gate, (k + 1) % RANDOM_QUBITS, target);
        } else {
          sv.applyGate(s, gate, target);
        }
      };
      apply(phase(psi));
      apply(rotationY(theta));
      apply(phase(phi));
    }
    assert.ok(Math.abs(sv.norm(s) - 1) <= TOLERANCE, `norm ${sv.norm(s)}`);
  });
});

describe('input validation', () => {
  test('createState rejects n outside 1..16', () => {
    assert.throws(() => sv.createState(0), RangeError);
    assert.throws(() => sv.createState(17), RangeError);
  });

  test('applyControlled rejects control equal to target', () => {
    assert.throws(() => sv.applyControlled(sv.createState(2), X, 1, 1), RangeError);
  });
});
