import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import {
  createState,
  applyGate,
  applyControlled,
  basisProbabilities,
} from '../../src/engine/statevector.js';
import { rotationY, phase, Z } from '../../src/engine/complex.js';
import { expectWithinSigma } from '../helpers/stats.js';
import {
  classicalCopy,
  readingCode,
  bitCodePhaseError,
  moreQubitsAlwaysBetter,
  uniformSampler,
} from '../fixtures/naive-qc-codes.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const SEED = 83;
const SIGMA_LIMIT = 4;
const QUBITS = 10;
const DEPTH = 20;
const SAMPLES = 4000;

const tol = (entry) => entry.tolerance.absolute ?? 0;
const findCase = (entry, fields) =>
  entry.cases.find((c) => Object.entries(fields).every(([key, value]) => c[key] === value));

describe('no-cloning: a classical copy claims fidelity 1 where the quantum value is below 1', () => {
  for (const c of G.cnot_copy_fidelity.cases.filter((c) => c.value < 1)) {
    test(`theta = ${c.theta}: the naive copy misses the golden fidelity`, () => {
      assert.ok(Math.abs(classicalCopy(c.theta) - c.value) > tol(G.cnot_copy_fidelity));
    });
  }

  test('the naive copy is above the optimal cloner fidelity 5/6', () => {
    assert.ok(classicalCopy(Math.PI / 3) > G.optimal_cloner_fidelity.value);
  });
});

describe('reading code: the syndrome depends on the state and the fidelity is 1/2', () => {
  const ERROR_QUBIT = 1;
  const readHalf = readingCode(1 / Math.SQRT2, ERROR_QUBIT);
  const readSixTenths = readingCode(0.6, ERROR_QUBIT);

  test('the syndrome probabilities differ between alpha = 1/sqrt(2) and 0.6', () => {
    assert.notDeepEqual(readHalf.syndromeProbabilities, readSixTenths.syndromeProbabilities);
  });

  test('the fidelity at alpha = 1/sqrt(2) misses the golden recovered fidelity 1', () => {
    assert.ok(
      Math.abs(readHalf.fidelity - G.three_qubit_code_recovered_fidelity.value) >
        tol(G.three_qubit_code_recovered_fidelity),
    );
  });
});

describe('bit-only code on phase errors: it is worse than the bare qubit', () => {
  test('p = 0.1 gives the golden phase error 0.244', () => {
    const entry = findCase(G.bit_code_phase_error, { p: 0.1 });
    assert.ok(Math.abs(bitCodePhaseError(0.1) - entry.value) <= tol(G.bit_code_phase_error));
  });

  test('p = 0.1 misses the protected logical error 0.028', () => {
    const entry = findCase(G.three_qubit_code_logical_error, { p: 0.1 });
    assert.ok(Math.abs(bitCodePhaseError(0.1) - entry.value) > tol(G.three_qubit_code_logical_error));
  });
});

describe('threshold: a longer code is not always better above threshold', () => {
  test('at p = 0.6 the naive belief says d = 5 beats d = 3', () => {
    assert.ok(moreQubitsAlwaysBetter(0.6, 5) < moreQubitsAlwaysBetter(0.6, 3));
  });

  test('the golden values say d = 5 is worse than d = 3 at p = 0.6', () => {
    const d3 = findCase(G.repetition_code_logical_error, { p: 0.6, d: 3 });
    const d5 = findCase(G.repetition_code_logical_error, { p: 0.6, d: 5 });
    assert.ok(d5.value > d3.value);
  });

  test('the naive belief misses the golden d = 3 value 0.648', () => {
    const entry = findCase(G.repetition_code_logical_error, { p: 0.6, d: 3 });
    assert.ok(Math.abs(moreQubitsAlwaysBetter(0.6, 3) - entry.value) > tol(G.repetition_code_logical_error));
  });
});

describe('random circuits: a uniform sampler is not Porter-Thomas', () => {
  const stream = createStream(SEED, 'physics');
  let index = 0;
  const uniform = () => stream.at(index++);

  function randomCircuitProbabilities() {
    const state = createState(QUBITS);
    for (let layer = 0; layer < DEPTH; layer += 1) {
      for (let q = 0; q < QUBITS; q += 1) {
        applyGate(state, rotationY(Math.PI * uniform()), q);
        applyGate(state, phase(2 * Math.PI * uniform()), q);
      }
      for (let q = layer % 2; q + 1 < QUBITS; q += 2) {
        applyControlled(state, Z, q, q + 1);
      }
    }
    return basisProbabilities(state);
  }

  const probs = randomCircuitProbabilities();
  const N = 2 ** QUBITS;
  const values = Array.from({ length: SAMPLES }, () => N * probs[uniformSampler(QUBITS, uniform)]);
  const mean = values.reduce((sum, v) => sum + v, 0) / SAMPLES;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (SAMPLES - 1);
  const sigma = Math.sqrt(variance / SAMPLES);
  const porterThomas = findCase(G.porter_thomas_sampled, { n: QUBITS });

  test('the uniform sampler estimator is 1 within 4 sigma', () => {
    expectWithinSigma(mean, 1, sigma, SIGMA_LIMIT);
  });

  test('the uniform sampler is more than 4 sigma away from the Porter-Thomas value 2N/(N + 1)', () => {
    assert.ok(Math.abs(mean - porterThomas.value) > SIGMA_LIMIT * sigma);
  });
});
