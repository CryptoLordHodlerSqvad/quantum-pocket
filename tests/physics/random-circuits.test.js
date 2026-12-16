import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import { createState, basisProbabilities, norm } from '../../src/engine/statevector.js';
import { applyPermutation, applySwap } from '../../src/engine/gates.js';
import { measureAll } from '../../src/engine/measurement.js';
import { copyState } from '../../src/engine/qubit.js';
import { randomLayer } from '../helpers/random-circuit.js';
import { expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const SEED = 84;
const SIGMA_LIMIT = 4;
const NORM_LAYERS = 10;
const SCAN_QUBITS = [10, 12];
const SCAN_LAYERS = { 10: 30, 12: 60 };
const BAND = 0.05;
const SAMPLES = 3000;
const MEASURED_DEPTH = { 10: 23, 12: 36 };
const NORM_QUBITS = Array.from({ length: 10 }, (_, k) => k + 3);
const SAMPLE_QUBITS = [10, 12];

const findCase = (entry, fields) =>
  entry.cases.find((c) => Object.entries(fields).every(([key, value]) => c[key] === value));

function streamUniform() {
  const stream = createStream(SEED, 'physics');
  let index = 0;
  return () => stream.at(index++);
}

function collisionAfterEachLayer(n, layers) {
  const state = createState(n);
  const next = streamUniform();
  const dim = 2 ** n;
  return Array.from({ length: layers }, (_, layer) => {
    randomLayer(state, layer, next);
    const sumSquares = basisProbabilities(state).reduce((sum, p) => sum + p * p, 0);
    return dim * sumSquares;
  });
}

function circuitState(n, layers, next) {
  const state = createState(n);
  for (let layer = 0; layer < layers; layer += 1) randomLayer(state, layer, next);
  return state;
}

describe('norm: random circuits, a swap and a permutation keep the state normalised', () => {
  for (const n of NORM_QUBITS) {
    test(`n = ${n}: norm is 1 within 1e-10`, () => {
      const next = streamUniform();
      const state = circuitState(n, NORM_LAYERS, next);
      applySwap(state, 0, n - 1);
      applyPermutation(state, (x) => x ^ 1);
      assert.ok(Math.abs(norm(state) - 1) <= 1e-10);
    });
  }
});

describe('depth: the collision statistic reaches the Porter-Thomas band and stays there', () => {
  for (const n of SCAN_QUBITS) {
    const layers = SCAN_LAYERS[n];
    const N = 2 ** n;
    const target = (2 * N) / (N + 1);
    const collisions = collisionAfterEachLayer(n, layers);
    const inBand = (c) => Math.abs(c - target) <= BAND * target;
    const reachesBand = (d) => [0, 1, 2].every((k) => inBand(collisions[d - 1 + k]));

    test(`n = ${n}: the first layer is far from Porter-Thomas, more than 20 %`, () => {
      assert.ok(Math.abs(collisions[0] - target) / target > 0.2);
    });

    test(`n = ${n}: the first depth whose next two layers stay in band is ${MEASURED_DEPTH[n]}`, () => {
      const found = Array.from({ length: layers - 2 }, (_, k) => k + 1).find(reachesBand);
      assert.equal(found, MEASURED_DEPTH[n]);
    });
  }
});

describe('porter-thomas: sampled strings give the golden collision value, uniform sampling does not', () => {
  for (const n of SAMPLE_QUBITS) {
    const N = 2 ** n;
    const next = streamUniform();
    const state = circuitState(n, MEASURED_DEPTH[n] + 2, next);
    const probs = basisProbabilities(state);
    const sampledValues = Array.from({ length: SAMPLES }, () => {
      const index = measureAll(copyState(state), next());
      return N * probs[index];
    });
    const mean = sampledValues.reduce((sum, v) => sum + v, 0) / SAMPLES;
    const variance =
      sampledValues.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (SAMPLES - 1);
    const sigma = Math.sqrt(variance / SAMPLES);
    const golden = findCase(G.porter_thomas_sampled, { n }).value;

    test(`n = ${n}: the plain mean over all strings is 1`, () => {
      const plainMean = probs.reduce((sum, p) => sum + N * p, 0) / N;
      assert.ok(Math.abs(plainMean - 1) <= 1e-9);
    });

    test(`n = ${n}: sampled estimator is within 4 sigma of the golden value`, () => {
      expectWithinSigma(mean, golden, sigma, SIGMA_LIMIT);
    });

    test(`n = ${n}: sampled estimator is more than 4 sigma away from 1`, () => {
      assert.ok(Math.abs(mean - 1) > SIGMA_LIMIT * sigma);
    });
  }
});
