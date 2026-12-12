import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as sv from '../../src/engine/statevector.js';
import { phase, rotationY } from '../../src/engine/complex.js';
import { bellPair, jointProbabilities } from '../../src/engine/qubit2.js';
import { chshEstimate, chshS, createTallies, measurePairs } from '../../src/engine/bell.js';
import { createStream } from '../../src/engine/rng.js';

const readJson = async (path) => JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));
const golden = await readJson('./golden.json');
const ch10 = await readJson('../../data/chapters/ch10.json');
const B = golden.bell;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;

const DEG = Math.PI / 180;
const ANGLES = Object.fromEntries(Object.entries(ch10.experiment.angles).map(([k, v]) => [k, v * DEG]));
const TOLERANCE = 1e-12;
const ESTIMATE_PAIRS = 40000;
const SEED = 13;

function randomTwoQubitState(draws) {
  const state = sv.createState(2);
  for (let idx = 0; idx < state.amps.length; idx += 1) state.amps[idx] = 2 * draws.next() - 1;
  const norm = Math.sqrt(state.amps.reduce((sum, v) => sum + v * v, 0));
  state.amps.forEach((v, idx) => {
    state.amps[idx] = v / norm;
  });
  return state;
}

function randomAngles(draws) {
  return { a: draws.next() * Math.PI, aPrime: draws.next() * Math.PI, b: draws.next() * Math.PI, bPrime: draws.next() * Math.PI };
}

function randomProductState(draws) {
  const state = sv.createState(2);
  for (const qubit of [0, 1]) {
    sv.applyGate(state, rotationY(draws.next() * 2 * Math.PI), qubit);
    sv.applyGate(state, phase(draws.next() * 2 * Math.PI), qubit);
  }
  return state;
}

function estimateAt(state, pairs, seed) {
  return chshEstimate(measurePairs(createTallies(), state, ANGLES, pairs, createStream(seed, 'physics')));
}

describe('chsh exact value', () => {
  test('bell pair at the CHSH angles gives 2 sqrt 2, golden and ch10', () => {
    const s = chshS(bellPair(), ANGLES);
    assert.ok(Math.abs(s - B.chsh_ideal.value) <= B.chsh_ideal.tolerance.absolute);
    assert.ok(Math.abs(s - ch10.experiment.idealS) <= 1e-4);
  });

  test('Tsirelson: 500 random two-qubit states and angles stay within 2 sqrt 2', () => {
    const stream = createStream(11, 'physics');
    for (let t = 0; t < 500; t += 1) {
      const draws = stream.event(t);
      const s = chshS(randomTwoQubitState(draws), randomAngles(draws));
      assert.ok(Math.abs(s) <= B.chsh_ideal.value + TOLERANCE);
    }
  });

  test('local bound: 500 random product states stay within 2', () => {
    const stream = createStream(12, 'physics');
    for (let t = 0; t < 500; t += 1) {
      const draws = stream.event(t);
      const s = chshS(randomProductState(draws), randomAngles(draws));
      assert.ok(Math.abs(s) <= B.local_bound.value + TOLERANCE);
    }
  });
});

describe('chsh estimate from measured pairs', () => {
  test('40000 pairs: S within sigma limit of 2 sqrt 2, error bar near sqrt(N)', () => {
    const e = estimateAt(bellPair(), ESTIMATE_PAIRS, SEED);
    assert.ok(Math.abs(e.S - B.chsh_ideal.value) <= SIGMA_LIMIT * e.error);
    assert.ok(Math.abs(e.error / Math.sqrt(4 * 0.5 / 10000) - 1) <= 0.1);
    assert.ok(e.S > ch10.experiment.wallS + SIGMA_LIMIT * e.error);
  });

  test('each side passes half of the pairs within sigma limit', () => {
    const e = estimateAt(bellPair(), ESTIMATE_PAIRS, SEED);
    const sigma = Math.sqrt(0.25 / ESTIMATE_PAIRS);
    assert.ok(Math.abs(e.passA - B.one_side_pass.value) <= SIGMA_LIMIT * sigma);
    assert.ok(Math.abs(e.passB - B.one_side_pass.value) <= SIGMA_LIMIT * sigma);
  });

  test('the error bar settles: 4 times the pairs halve it', () => {
    const small = estimateAt(bellPair(), ESTIMATE_PAIRS, SEED);
    const large = estimateAt(bellPair(), 4 * ESTIMATE_PAIRS, SEED);
    assert.ok(large.error >= 0.45 * small.error && large.error <= 0.55 * small.error);
  });

  test('continuity: two calls of 20000 pairs equal one call of 40000', () => {
    const stream = createStream(SEED, 'physics');
    const once = measurePairs(createTallies(), bellPair(), ANGLES, ESTIMATE_PAIRS, stream);
    const twice = createTallies();
    measurePairs(twice, bellPair(), ANGLES, ESTIMATE_PAIRS / 2, stream);
    measurePairs(twice, bellPair(), ANGLES, ESTIMATE_PAIRS / 2, stream);
    assert.deepEqual(twice, once);
  });

  test('product state |HH>: estimate matches the exact S, and S stays below 2', () => {
    const state = sv.createState(2);
    const e = estimateAt(state, ESTIMATE_PAIRS, 14);
    assert.ok(Math.abs(e.S - chshS(state, ANGLES)) <= SIGMA_LIMIT * e.error);
    assert.ok(e.S < 2);
  });

  test('no estimate until every setting has at least two pairs', () => {
    assert.equal(chshEstimate(createTallies()), null);
    const stream = createStream(SEED, 'physics');
    assert.equal(chshEstimate(measurePairs(createTallies(), bellPair(), ANGLES, 5, stream)), null);
    assert.equal(typeof chshEstimate(measurePairs(createTallies(), bellPair(), ANGLES, 8, stream)), 'object');
  });
});

describe('rotation sign and input errors', () => {
  test('side A at 45 deg against 0 deg: passPass is cos^2(22.5 deg)', () => {
    const state = sv.createState(2);
    sv.applyGate(state, rotationY(Math.PI / 2), 0);
    const p = jointProbabilities(state, 22.5 * DEG, 0);
    assert.ok(Math.abs(p.passPass - 0.8535533905932737) <= TOLERANCE);
  });

  test('RangeError for a count that is not a non-negative integer', () => {
    const stream = createStream(SEED, 'physics');
    assert.throws(() => measurePairs(createTallies(), bellPair(), ANGLES, -1, stream), RangeError);
    assert.throws(() => measurePairs(createTallies(), bellPair(), ANGLES, 1.5, stream), RangeError);
  });

  test('RangeError for a non-finite angle', () => {
    assert.throws(() => chshS(bellPair(), { ...ANGLES, a: NaN }), RangeError);
  });
});
