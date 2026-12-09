import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as sv from '../../src/engine/statevector.js';
import { H, X, Z, phase, rotationY } from '../../src/engine/complex.js';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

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

describe('projective measurement', () => {
  const plusState = () => sv.applyGate(sv.createState(1), H, 0);
  const ghzState = () => {
    const s = sv.createState(3);
    sv.applyGate(s, H, 0);
    sv.applyControlled(s, X, 0, 1);
    sv.applyControlled(s, X, 1, 2);
    return s;
  };
  const physics = createStream(SEED, 'physics');

  test('repeated measurement of H|0> keeps the first outcome and norm 1', () => {
    const s = plusState();
    const first = sv.measure(s, 0, physics.at(0));
    assert.ok(Math.abs(sv.norm(s) - 1) <= TOLERANCE);
    for (let k = 1; k <= 10; k += 1) {
      assert.equal(sv.measure(s, 0, physics.at(k)), first);
      assert.ok(Math.abs(sv.norm(s) - 1) <= TOLERANCE);
    }
  });

  test('Born statistics: 20000 measurements of H|0> give 1 about half the time', () => {
    const SAMPLES = 20000;
    const bornStream = createStream(5, 'physics');
    let ones = 0;
    for (let i = 0; i < SAMPLES; i += 1) {
      ones += sv.measure(plusState(), 0, bornStream.at(i));
    }
    const sigma = binomialSigma(SAMPLES, 0.5);
    expectWithinSigma(ones, SAMPLES / 2, sigma, golden.thresholds.sigma_limit.value);
  });

  test('GHZ: measuring qubit 0 fixes the outcome of qubits 1 and 2', () => {
    const s = ghzState();
    const outcome = sv.measure(s, 0, physics.at(0));
    assert.ok(Math.abs(sv.probability(s, 1, outcome) - 1) <= TOLERANCE);
    assert.ok(Math.abs(sv.probability(s, 2, outcome) - 1) <= TOLERANCE);
  });

  test('reduced density matrix of H|0> is [[1/2, 1/2], [1/2, 1/2]]', () => {
    const rho = sv.reducedDensityMatrix(plusState(), 0);
    rho.re.forEach((v) => assert.ok(Math.abs(v - 0.5) <= TOLERANCE));
    rho.im.forEach((v) => assert.ok(Math.abs(v) <= TOLERANCE));
  });

  test('reduced density matrix of qubit 1 in GHZ is diag(1/2, 1/2)', () => {
    const rho = sv.reducedDensityMatrix(ghzState(), 1);
    assert.ok(Math.abs(rho.re[0] - 0.5) <= TOLERANCE);
    assert.ok(Math.abs(rho.re[3] - 0.5) <= TOLERANCE);
    assert.ok(Math.abs(rho.re[1]) <= TOLERANCE);
    assert.ok(Math.abs(rho.re[2]) <= TOLERANCE);
    rho.im.forEach((v) => assert.ok(Math.abs(v) <= TOLERANCE));
  });

  test('returned density matrix arrays are frozen', () => {
    const rho = sv.reducedDensityMatrix(plusState(), 0);
    assert.ok(Object.isFrozen(rho));
    assert.ok(Object.isFrozen(rho.re));
    assert.ok(Object.isFrozen(rho.im));
  });
});

describe('measurement at certainty', () => {
  test('X on |0> measured with u just below 1 returns 1 with finite amplitudes and norm 1', () => {
    const s = sv.applyGate(sv.createState(1), X, 0);
    assert.equal(sv.measure(s, 0, 0.9999999999999999), 1);
    assert.ok(s.amps.every(Number.isFinite));
    assert.ok(Math.abs(sv.norm(s) - 1) <= TOLERANCE);
  });

  test('|0> measured with u = 0 returns 0 with finite amplitudes and norm 1', () => {
    const s = sv.createState(1);
    assert.equal(sv.measure(s, 0, 0), 0);
    assert.ok(s.amps.every(Number.isFinite));
    assert.ok(Math.abs(sv.norm(s) - 1) <= TOLERANCE);
  });
});
