import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createStream } from '../../src/engine/rng.js';
import { createState, applyGate, probability } from '../../src/engine/statevector.js';
import { H } from '../../src/engine/complex.js';
import { pauliExpectation } from '../../src/engine/measurement.js';
import {
  pauliChannel,
  bitFlip,
  phaseFlip,
  depolarizing,
  samplePauli,
  applyChannel,
  sampleTwoQubitPauli,
  applyTwoQubitChannel,
} from '../../src/engine/noise.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const SEED = 85;
const DRAWS = 20000;
const PAIR_DRAWS = 30000;
const PAIR_P = 0.15;
const PAIR_STRINGS = [
  'IX', 'IY', 'IZ', 'XI', 'XX', 'XY', 'XZ', 'YI', 'YX', 'YY', 'YZ', 'ZI', 'ZX', 'ZY', 'ZZ',
];

function plusState() {
  const state = createState(1);
  applyGate(state, H, 0);
  return state;
}

function meanOfTrajectories(channel, prepare, observe) {
  const stream = createStream(SEED, 'physics');
  const values = [];
  for (let i = 0; i < DRAWS; i += 1) {
    const state = prepare();
    applyChannel(state, 0, channel, stream.at(i));
    values.push(observe(state));
  }
  const mean = values.reduce((sum, v) => sum + v, 0) / DRAWS;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (DRAWS - 1);
  return { mean, sigma: Math.sqrt(variance / DRAWS) };
}

describe('pauliChannel', () => {
  test('rejects x + y + z above 1, negative and NaN probabilities', () => {
    assert.throws(() => pauliChannel({ x: 0.6, y: 0.6, z: 0 }), RangeError);
    assert.throws(() => pauliChannel({ x: -0.1, y: 0, z: 0 }), RangeError);
    assert.throws(() => pauliChannel({ x: Number.NaN, y: 0, z: 0 }), RangeError);
  });
});

describe('samplePauli', () => {
  test('depolarizing(0.3): X, Y, Z each near 0.1 and I near 0.7', () => {
    const stream = createStream(SEED, 'physics');
    const channel = depolarizing(0.3);
    const counts = { I: 0, X: 0, Y: 0, Z: 0 };
    for (let i = 0; i < DRAWS; i += 1) counts[samplePauli(channel, stream.at(i))] += 1;
    expectWithinSigma(counts.X, DRAWS * 0.1, binomialSigma(DRAWS, 0.1));
    expectWithinSigma(counts.Y, DRAWS * 0.1, binomialSigma(DRAWS, 0.1));
    expectWithinSigma(counts.Z, DRAWS * 0.1, binomialSigma(DRAWS, 0.1));
    expectWithinSigma(counts.I, DRAWS * 0.7, binomialSigma(DRAWS, 0.7));
  });

  test('the same seed gives the same sequence of characters', () => {
    const channel = depolarizing(0.3);
    const sequence = (stream) =>
      Array.from({ length: 200 }, (_, i) => samplePauli(channel, stream.at(i)));
    assert.deepEqual(
      sequence(createStream(SEED, 'physics')),
      sequence(createStream(SEED, 'physics')),
    );
  });
});

describe('trajectories', () => {
  test('bitFlip(0.2) on |0>: probability of 1 averages to 0.2', () => {
    const { mean, sigma } = meanOfTrajectories(
      bitFlip(0.2),
      () => createState(1),
      (state) => probability(state, 0, 1),
    );
    expectWithinSigma(mean, 0.2, sigma);
  });

  test('phaseFlip(0.2) on H|0>: <X> averages to 1 - 2 * 0.2', () => {
    const { mean, sigma } = meanOfTrajectories(
      phaseFlip(0.2),
      plusState,
      (state) => pauliExpectation(state, 'X'),
    );
    expectWithinSigma(mean, 1 - 2 * 0.2, sigma);
  });

  test('depolarizing(0.3) on H|0>: <X> averages to 1 - 4 * 0.3 / 3', () => {
    const { mean, sigma } = meanOfTrajectories(
      depolarizing(0.3),
      plusState,
      (state) => pauliExpectation(state, 'X'),
    );
    expectWithinSigma(mean, 1 - (4 * 0.3) / 3, sigma);
  });
});

describe('sampleTwoQubitPauli', () => {
  test('p = 0.15: II near 0.85, each of the 15 strings near 0.01', () => {
    const stream = createStream(SEED, 'physics');
    const counts = new Map(['II', ...PAIR_STRINGS].map((s) => [s, 0]));
    for (let i = 0; i < PAIR_DRAWS; i += 1) {
      const pair = sampleTwoQubitPauli(PAIR_P, stream.at(2 * i), stream.at(2 * i + 1));
      counts.set(pair, counts.get(pair) + 1);
    }
    expectWithinSigma(counts.get('II'), PAIR_DRAWS * 0.85, binomialSigma(PAIR_DRAWS, 0.85));
    for (const s of PAIR_STRINGS) {
      expectWithinSigma(counts.get(s), PAIR_DRAWS * 0.01, binomialSigma(PAIR_DRAWS, 0.01));
    }
  });
});

describe('applyTwoQubitChannel', () => {
  test('sampled XI on a 3-qubit state flips qubit 2 only', () => {
    const state = createState(3);
    const pair = applyTwoQubitChannel(state, 2, 0, 1, 0, 0.2);
    assert.equal(pair, 'XI');
    assert.equal(probability(state, 2, 1), 1);
    assert.equal(probability(state, 0, 1), 0);
    assert.equal(probability(state, 1, 1), 0);
  });
});
