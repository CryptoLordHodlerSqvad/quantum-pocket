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
import { H, X, Z, rotationY } from '../../src/engine/complex.js';
import {
  measureAll,
  pauliExpectation,
  measurePauli,
} from '../../src/engine/measurement.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const SEED = 84;
const DRAWS = 8000;
const BELL_DRAWS = 4000;
const TOLERANCE = 1e-12;
const U_VALUES = [0, 0.25, 0.5, 0.75, 0.999];
const ALPHA_BETA = [
  [0.6, 0.8],
  [Math.SQRT1_2, Math.SQRT1_2],
];

function hadamardState() {
  const state = createState(3);
  for (let k = 0; k < 3; k += 1) applyGate(state, H, k);
  return state;
}

function bellState() {
  const state = createState(2);
  applyGate(state, H, 0);
  applyControlled(state, X, 0, 1);
  return state;
}

function encode(alpha, beta) {
  const state = createState(3);
  applyGate(state, rotationY(2 * Math.atan2(beta, alpha)), 0);
  applyControlled(state, X, 0, 1);
  applyControlled(state, X, 0, 2);
  return state;
}

function overlap(a, b) {
  let re = 0;
  let im = 0;
  for (let k = 0; k < a.amps.length; k += 2) {
    re += a.amps[k] * b.amps[k] + a.amps[k + 1] * b.amps[k + 1];
    im += a.amps[k] * b.amps[k + 1] - a.amps[k + 1] * b.amps[k];
  }
  return re * re + im * im;
}

function syndrome(state, u) {
  return [measurePauli(state, 'ZZI', u), measurePauli(state, 'IZZ', u)];
}

const EXPECTED_SYNDROME = [
  { error: null, syndrome: [1, 1] },
  { error: 0, syndrome: [-1, 1] },
  { error: 1, syndrome: [-1, -1] },
  { error: 2, syndrome: [1, -1] },
];

const QUBIT_NAMED_BY_SYNDROME = { '-1,1': 0, '-1,-1': 1, '1,-1': 2 };

describe('measureAll', () => {
  test('H^3|0> gives each of the 8 strings with frequency 1/8', () => {
    const stream = createStream(SEED, 'physics');
    const counts = new Array(8).fill(0);
    const sigma = binomialSigma(DRAWS, 1 / 8);
    for (let i = 0; i < DRAWS; i += 1) {
      const state = hadamardState();
      const index = measureAll(state, stream.at(i));
      counts[index] += 1;
      assert.equal(basisProbabilities(state)[index], 1);
    }
    for (const count of counts) expectWithinSigma(count, DRAWS / 8, sigma);
  });

  test('basis state is returned for every u', () => {
    for (const u of U_VALUES) {
      const state = createState(3);
      applyGate(state, X, 1);
      assert.equal(measureAll(state, u), 2);
    }
  });
});

describe('pauliExpectation', () => {
  test('Bell state: ZZ=1, XX=1, ZI=0, YY=-1', () => {
    const state = bellState();
    assert.ok(Math.abs(pauliExpectation(state, 'ZZ') - 1) <= TOLERANCE);
    assert.ok(Math.abs(pauliExpectation(state, 'XX') - 1) <= TOLERANCE);
    assert.ok(Math.abs(pauliExpectation(state, 'ZI')) <= TOLERANCE);
    assert.ok(Math.abs(pauliExpectation(state, 'YY') + 1) <= TOLERANCE);
  });
});

describe('measurePauli', () => {
  test('Bell state ZI: outcomes +1 and -1 each with frequency 1/2, state collapses', () => {
    const stream = createStream(SEED, 'physics');
    const sigma = binomialSigma(BELL_DRAWS, 1 / 2);
    let plus = 0;
    for (let i = 0; i < BELL_DRAWS; i += 1) {
      const state = bellState();
      const outcome = measurePauli(state, 'ZI', stream.at(i));
      if (outcome === 1) plus += 1;
      const probs = basisProbabilities(state);
      assert.equal(probs[outcome === 1 ? 0 : 3], 1);
    }
    expectWithinSigma(plus, BELL_DRAWS / 2, sigma);
  });

  test('bit-flip code syndromes are deterministic for both alpha, beta pairs and every error', () => {
    for (const [alpha, beta] of ALPHA_BETA) {
      for (const { error, syndrome: expected } of EXPECTED_SYNDROME) {
        for (const u of U_VALUES) {
          const state = encode(alpha, beta);
          if (error !== null) applyGate(state, X, error);
          assert.deepEqual(syndrome(state, u), expected);
        }
      }
    }
  });

  test('a Z error leaves both bit-code syndromes at +1', () => {
    for (const [alpha, beta] of ALPHA_BETA) {
      for (let k = 0; k < 3; k += 1) {
        for (const u of U_VALUES) {
          const state = encode(alpha, beta);
          applyGate(state, Z, k);
          assert.deepEqual(syndrome(state, u), [1, 1]);
        }
      }
    }
  });

  test('correcting the syndrome named qubit recovers the encoded state with fidelity 1', () => {
    const target = G.three_qubit_code_recovered_fidelity;
    for (const [alpha, beta] of ALPHA_BETA) {
      for (const { error, syndrome: expected } of EXPECTED_SYNDROME.slice(1)) {
        const state = encode(alpha, beta);
        applyGate(state, X, error);
        const named = QUBIT_NAMED_BY_SYNDROME[expected.join(',')];
        assert.equal(named, error);
        syndrome(state, 0.5);
        applyGate(state, X, named);
        const fidelity = overlap(encode(alpha, beta), state);
        assert.ok(Math.abs(fidelity - target.value) <= target.tolerance.absolute);
      }
    }
  });
});
