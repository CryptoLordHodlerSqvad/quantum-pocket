import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import { applyGate } from '../../src/engine/statevector.js';
import { X, Y, Z } from '../../src/engine/complex.js';
import { applyChannel, bitFlip, phaseFlip } from '../../src/engine/noise.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';
import { encodeBit, correctBit, encodeShor, correctShor, fidelity } from '../helpers/codes.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const SEED = 85;
const TRAJECTORIES = 20000;
const SYNDROME_RUNS = 1000;
const BARE_QUBIT_ERROR = 0.1;
const FAILURE_FIDELITY = 0.5;
const BIT_QUBITS = 3;
const SHOR_QUBITS = 9;
const ALPHA_BETA = [
  [0.6, 0.8],
  [Math.SQRT1_2, Math.SQRT1_2],
];
const PAULIS = Object.freeze({ X, Y, Z });
const PAULI_NAMES = Object.keys(PAULIS);
const MEASURE_STREAM = 'physics';

function findCase(entry, p) {
  return entry.cases.find((c) => c.p === p);
}

function failureRate(p, channel, correct) {
  const stream = createStream(SEED, MEASURE_STREAM);
  let failures = 0;
  for (let i = 0; i < TRAJECTORIES; i += 1) {
    const draws = stream.event(i);
    const state = encodeBit(1, 0);
    for (let q = 0; q < BIT_QUBITS; q += 1) applyChannel(state, q, channel(p), draws.next());
    correct(state, draws);
    if (fidelity(state, encodeBit(1, 0)) < FAILURE_FIDELITY) failures += 1;
  }
  return failures;
}

function bitCorrect(state, draws) {
  return correctBit(state, draws.next(), draws.next());
}

function syndromeFor(alpha, beta, draws) {
  const state = encodeBit(alpha, beta);
  const errors = [draws.next(), draws.next(), draws.next()];
  for (let q = 0; q < BIT_QUBITS; q += 1) applyChannel(state, q, bitFlip(0.5), errors[q]);
  return correctBit(state, draws.next(), draws.next());
}

describe('three-qubit bit code under bit-flip trajectories', () => {
  for (const p of [0.01, 0.1]) {
    test(`logical failure rate at p = ${p} matches the golden value`, () => {
      const expected = findCase(G.three_qubit_code_logical_error, p).value;
      const failures = failureRate(p, bitFlip, bitCorrect);
      expectWithinSigma(failures, TRAJECTORIES * expected, binomialSigma(TRAJECTORIES, expected), 3);
    });
  }

  test('syndrome pair does not depend on alpha, beta', () => {
    const stream = createStream(SEED, MEASURE_STREAM);
    for (let i = 0; i < SYNDROME_RUNS; i += 1) {
      const theta = stream.at(i) * Math.PI;
      const reference = syndromeFor(1, 0, stream.event(i));
      const syndrome = syndromeFor(Math.cos(theta), Math.sin(theta), stream.event(i));
      assert.deepEqual(syndrome, reference);
    }
  });
});

describe('bit code under phase-flip trajectories', () => {
  test('logical failure matches the golden value and is worse than the bare qubit', () => {
    const [alpha, beta] = ALPHA_BETA[1];
    const stream = createStream(SEED, MEASURE_STREAM);
    const expected = G.bit_code_phase_error.cases[0].value;
    let failures = 0;
    for (let i = 0; i < TRAJECTORIES; i += 1) {
      const draws = stream.event(i);
      const state = encodeBit(alpha, beta);
      for (let q = 0; q < BIT_QUBITS; q += 1) applyChannel(state, q, phaseFlip(BARE_QUBIT_ERROR), draws.next());
      bitCorrect(state, draws);
      if (fidelity(state, encodeBit(alpha, beta)) < FAILURE_FIDELITY) failures += 1;
    }
    const sigma = binomialSigma(TRAJECTORIES, expected);
    expectWithinSigma(failures, TRAJECTORIES * expected, sigma, 3);
    assert.ok(failures / TRAJECTORIES > BARE_QUBIT_ERROR);
  });
});

describe('Shor 9-qubit code', () => {
  const expected = G.shor_code_recovered_fidelity;
  const tolerance = expected.tolerance.absolute;

  for (const [alpha, beta] of ALPHA_BETA) {
    for (const name of PAULI_NAMES) {
      for (let q = 0; q < SHOR_QUBITS; q += 1) {
        test(`${name} on qubit ${q} is corrected for alpha=${alpha.toFixed(3)}`, () => {
          const stream = createStream(SEED, MEASURE_STREAM).event(0);
          const state = encodeShor(alpha, beta);
          applyGate(state, PAULIS[name], q);
          correctShor(state, () => stream.next());
          const value = fidelity(state, encodeShor(alpha, beta));
          assert.ok(Math.abs(value - expected.value) <= tolerance);
        });
      }
    }
  }
});

describe('bit code alone with a Z error', () => {
  test('Z on qubit 0 gives syndrome (+1, +1) and fidelity 0', () => {
    const [alpha, beta] = ALPHA_BETA[1];
    const state = encodeBit(alpha, beta);
    applyGate(state, Z, 0);
    assert.deepEqual(correctBit(state, 0.5, 0.5), [1, 1]);
    assert.ok(Math.abs(fidelity(state, encodeBit(alpha, beta))) <= 1e-12);
  });
});
