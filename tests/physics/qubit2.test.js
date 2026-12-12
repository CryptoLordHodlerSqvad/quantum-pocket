import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as sv from '../../src/engine/statevector.js';
import { X, H, rotationY } from '../../src/engine/complex.js';
import { bellPair, correlation, jointProbabilities, measurePair } from '../../src/engine/qubit2.js';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const B = golden.bell;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;

const TOLERANCE = 1e-12;
const SEED = 7;
const PAIRS = 20000;
const DEG = Math.PI / 180;
const ANGLE_A = 10 * DEG;
const ANGLES_B = [0, 0.3, 1.1, 2];

const asymmetricPair = () => {
  const state = sv.createState(2);
  sv.applyGate(state, rotationY(0.7), 0);
  sv.applyControlled(state, X, 0, 1);
  return sv.applyGate(state, H, 1);
};

describe('bell pair', () => {
  test('bellPair is two qubits, amplitudes (|00> + |11>) / sqrt 2', () => {
    const state = bellPair();
    assert.equal(state.n, 2);
    const p = sv.basisProbabilities(state);
    [0.5, 0, 0, 0.5].forEach((v, i) => assert.ok(Math.abs(p[i] - v) <= TOLERANCE));
  });

  test('correlation at every golden delta matches E = cos 2(a - b)', () => {
    for (const { deltaDeg, value } of B.correlation.cases) {
      for (const b of [0, 30 * DEG]) {
        const e = correlation(bellPair(), b + deltaDeg * DEG, b);
        assert.ok(Math.abs(e - value) <= B.correlation.tolerance.absolute);
      }
    }
  });

  test('joint probabilities at 22.5 deg: passPass = cos^2 / 2 and they sum to 1', () => {
    const p = jointProbabilities(bellPair(), 0, 22.5 * DEG);
    assert.ok(Math.abs(p.passPass - 0.4267766952966369) <= TOLERANCE);
    const sum = p.passPass + p.blockPass + p.passBlock + p.blockBlock;
    assert.ok(Math.abs(sum - 1) <= TOLERANCE);
  });

  test('no-signaling: one side passes the same whatever the other side does', () => {
    for (const make of [bellPair, asymmetricPair]) {
      const sideA = ANGLES_B.map((b) => {
        const p = jointProbabilities(make(), ANGLE_A, b);
        return p.passPass + p.passBlock;
      });
      const sideB = ANGLES_B.map((a) => {
        const p = jointProbabilities(make(), a, ANGLE_A);
        return p.passPass + p.blockPass;
      });
      for (const v of sideA) assert.ok(Math.abs(v - sideA[0]) <= TOLERANCE);
      for (const v of sideB) assert.ok(Math.abs(v - sideB[0]) <= TOLERANCE);
    }
    const p = jointProbabilities(bellPair(), ANGLE_A, 0.3);
    assert.ok(Math.abs(p.passPass + p.passBlock - B.one_side_pass.value) <= TOLERANCE);
  });
});

describe('pair measurement', () => {
  test('measurePair leaves the input amplitudes unchanged and returns +1 or -1', () => {
    const state = bellPair();
    const before = Array.from(state.amps);
    const stream = createStream(SEED, 'physics');
    for (let i = 0; i < 100; i += 1) {
      const draws = stream.event(i);
      const result = measurePair(state, 0, 22.5 * DEG, draws.next(), draws.next());
      for (const r of [result.a, result.b]) assert.ok(r === 1 || r === -1);
    }
    assert.deepEqual(Array.from(state.amps), before);
  });

  test('20000 pairs at 0 and 22.5 deg: equal results and side A passing match the physics', () => {
    const stream = createStream(SEED, 'physics');
    const state = bellPair();
    let equal = 0;
    let passedA = 0;
    for (let i = 0; i < PAIRS; i += 1) {
      const draws = stream.event(i);
      const result = measurePair(state, 0, 22.5 * DEG, draws.next(), draws.next());
      if (result.a === result.b) equal += 1;
      if (result.a === 1) passedA += 1;
    }
    const pSame = Math.cos(22.5 * DEG) ** 2;
    expectWithinSigma(equal, PAIRS * pSame, binomialSigma(PAIRS, pSame), SIGMA_LIMIT);
    expectWithinSigma(passedA, PAIRS * 0.5, binomialSigma(PAIRS, 0.5), SIGMA_LIMIT);
  });
});

describe('pair input errors', () => {
  test('RangeError for a state that is not two qubits', () => {
    assert.throws(() => correlation(sv.createState(1), 0, 0), RangeError);
    assert.throws(() => jointProbabilities(sv.createState(3), 0, 0), RangeError);
  });

  test('RangeError for a non-finite angle', () => {
    assert.throws(() => measurePair(bellPair(), NaN, 0, 0.5, 0.5), RangeError);
  });
});
