import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import { createState, basisProbabilities } from '../../src/engine/statevector.js';
import { measureAll } from '../../src/engine/measurement.js';
import { copyState } from '../../src/engine/qubit.js';
import { randomLayer } from '../helpers/random-circuit.js';
import { noisyLayer, countGates } from '../helpers/noisy-circuit.js';
import { expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer.xeb_gate_fidelity_model;
const CASE = G.cases.find((c) => c.n === 8 && c.layers === 30);

const N_QUBITS = 8;
const LAYERS = 30;
const SAMPLES = 3000;
const TRAJECTORIES = 2000;
const SIGMA_LIMIT = 4;
const AMP_TOLERANCE = 1e-12;

const ANGLE_SEED = 85;
const ERROR_SEED = 86;
const UNIFORM_SEED = 87;
const IDEAL_SAMPLE_SEED = 88;
const NOISY_SAMPLE_SEED = 89;

function counter(stream) {
  let index = 0;
  return () => stream.at(index++);
}

function idealCircuit() {
  const state = createState(N_QUBITS);
  const next = counter(createStream(ANGLE_SEED, 'physics'));
  for (let layer = 0; layer < LAYERS; layer += 1) randomLayer(state, layer, next);
  return state;
}

function noisyCircuit(e, trajectory) {
  const state = createState(N_QUBITS);
  const next = counter(createStream(ANGLE_SEED, 'physics'));
  const nextError = createStream(ERROR_SEED, 'physics').event(trajectory).next;
  for (let layer = 0; layer < LAYERS; layer += 1) noisyLayer(state, layer, next, e, nextError);
  return state;
}

function linearXeb(probs, sampledIndices) {
  const N = probs.length;
  const sumSquares = probs.reduce((sum, p) => sum + p * p, 0);
  const denominator = N * sumSquares - 1;
  const values = sampledIndices.map((x) => N * probs[x]);
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (values.length - 1);
  return {
    fidelity: (mean - 1) / denominator,
    sigma: Math.sqrt(variance / values.length) / denominator,
  };
}

const idealState = idealCircuit();
const idealProbs = basisProbabilities(idealState);
const idealStream = createStream(IDEAL_SAMPLE_SEED, 'physics');
const idealSamples = Array.from({ length: SAMPLES }, (_, s) =>
  measureAll(copyState(idealState), idealStream.at(s)),
);
const uniformStream = createStream(UNIFORM_SEED, 'physics');
const uniformSamples = Array.from({ length: SAMPLES }, (_, s) =>
  Math.floor(uniformStream.at(s) * 2 ** N_QUBITS),
);

describe('xeb: gate count of the model', () => {
  test('model: countGates(8, 30) equals the golden gate count', () => {
    assert.equal(countGates(N_QUBITS, LAYERS), CASE.gates);
  });
});

describe('xeb: ideal and uniform samples against the linear estimator', () => {
  test('ideal samples: F is within 4 sigma of 1', () => {
    const { fidelity, sigma } = linearXeb(idealProbs, idealSamples);
    expectWithinSigma(fidelity, 1, sigma, SIGMA_LIMIT);
  });

  test('uniform samples: F is within 4 sigma of 0', () => {
    const { fidelity, sigma } = linearXeb(idealProbs, uniformSamples);
    expectWithinSigma(fidelity, 0, sigma, SIGMA_LIMIT);
  });
});

describe('xeb: gate-fidelity model for noisy trajectories', () => {
  test('model: e = 0 reproduces the ideal state amplitudes within 1e-12', () => {
    const state = noisyCircuit(0, 0);
    const diff = state.amps.reduce(
      (m, a, k) => Math.max(m, Math.abs(a - idealState.amps[k])),
      0,
    );
    assert.ok(diff <= AMP_TOLERANCE);
  });

  test(`model: F of ${TRAJECTORIES} noisy trajectories is within the golden relative tolerance`, () => {
    const noiseStream = createStream(NOISY_SAMPLE_SEED, 'physics');
    const samples = Array.from({ length: TRAJECTORIES }, (_, t) =>
      measureAll(noisyCircuit(CASE.e, t), noiseStream.at(t)),
    );
    const { fidelity } = linearXeb(idealProbs, samples);
    const tolerance = G.tolerance.relative * CASE.value;
    assert.ok(Math.abs(fidelity - CASE.value) <= tolerance);
  });
});
