import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createState, probability } from '../../src/engine/statevector.js';
import { hadamardAll, inputProbability, oracle, prepareMinus } from '../helpers/circuits.js';
import {
  deutschClassical,
  djDeterministicWorstCalls,
  djRandomized,
  groverParallel,
  groverClassical,
} from '../fixtures/naive-qc.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const FLOAT_TOLERANCE = 1e-12;
const tolerance = (entry) => entry.tolerance.absolute ?? FLOAT_TOLERANCE;
const findCase = (entry, fields) =>
  entry.cases.find((c) => Object.entries(fields).every(([key, value]) => c[key] === value));
const near = (actual, expected, tol) => Math.abs(actual - expected) <= tol;
const inputs = (n) => Array.from({ length: n }, (_, qubit) => qubit);
const indicator = (target) => (x) => (x === target ? 1 : 0);
const parity = (x) => [...x.toString(2)].reduce((p, bit) => p ^ Number(bit), 0);

const ONE_BIT_FUNCTIONS = [() => 0, () => 1, (x) => x, (x) => 1 - x];

function deutschProbability(f) {
  const state = createState(2);
  prepareMinus(state, 1);
  hadamardAll(state, [0]);
  oracle(state, 1, f);
  hadamardAll(state, [0]);
  return probability(state, 0, f(0) ^ f(1));
}

describe('Deutsch: one oracle call gives f(0) XOR f(1) with probability 1', () => {
  test('every one-bit function reaches the golden success', () => {
    for (const f of ONE_BIT_FUNCTIONS) {
      const p = deutschProbability(f);
      assert.ok(near(p, G.deutsch_success.value, tolerance(G.deutsch_success)), `p = ${p}`);
    }
  });

  test('the naive classical guess misses the golden success', () => {
    for (const f of ONE_BIT_FUNCTIONS) {
      assert.ok(!near(deutschClassical(f), G.deutsch_success.value, tolerance(G.deutsch_success)));
    }
  });
});

const DJ_N = 6;
const DJ_CONSTANT = [() => 0, () => 1];
const DJ_BALANCED = [
  (x) => x & 1,
  parity,
  (x) => (x >= 2 ** (DJ_N - 1) ? 1 : 0),
];

function djInputZeroProbability(f) {
  const state = createState(DJ_N + 1);
  prepareMinus(state, DJ_N);
  hadamardAll(state, inputs(DJ_N));
  oracle(state, DJ_N, f);
  hadamardAll(state, inputs(DJ_N));
  return inputProbability(state, DJ_N, 0);
}

describe('Deutsch-Jozsa: one oracle call decides constant or balanced', () => {
  const entry = findCase(G.deutsch_jozsa_success, { n: DJ_N });

  test('constant f leaves the inputs at 0 with probability 1', () => {
    for (const f of DJ_CONSTANT) {
      assert.ok(near(djInputZeroProbability(f), 1, FLOAT_TOLERANCE));
    }
  });

  test('balanced f never leaves the inputs at 0', () => {
    for (const f of DJ_BALANCED) {
      assert.ok(near(djInputZeroProbability(f), 0, FLOAT_TOLERANCE));
    }
  });

  test('the right answer with one call is the golden probability', () => {
    const tol = tolerance(G.deutsch_jozsa_success);
    for (const f of DJ_CONSTANT) {
      assert.ok(near(djInputZeroProbability(f), entry.value, tol));
    }
    for (const f of DJ_BALANCED) {
      assert.ok(near(1 - djInputZeroProbability(f), entry.value, tol));
    }
  });

  test('the deterministic classical worst case needs the golden calls, not one', () => {
    const calls = findCase(G.deutsch_jozsa_deterministic_calls, { n: DJ_N }).value;
    assert.equal(djDeterministicWorstCalls(DJ_N), calls);
    assert.ok(calls > 1);
  });

  test('one randomized call says constant for every balanced f, so it is wrong with error 1', () => {
    for (const u of [0, 0.3, 0.999]) {
      for (const f of DJ_BALANCED) {
        assert.equal(djRandomized(f, DJ_N, 1, () => u), 'constant');
      }
    }
    const error = 1;
    assert.ok(!near(1 - error, entry.value, tolerance(G.deutsch_jozsa_success)));
  });
});

const GROVER_N = 3;
const GROVER_ITEMS = [5, 0];

function groverProbability(w, k) {
  const state = createState(GROVER_N + 1);
  prepareMinus(state, GROVER_N);
  hadamardAll(state, inputs(GROVER_N));
  for (let iteration = 0; iteration < k; iteration += 1) {
    oracle(state, GROVER_N, indicator(w));
    hadamardAll(state, inputs(GROVER_N));
    oracle(state, GROVER_N, indicator(0));
    hadamardAll(state, inputs(GROVER_N));
  }
  return inputProbability(state, GROVER_N, w);
}

describe('Grover: the amplitude follows sin^2((2k+1) theta), with the fall after k = 2', () => {
  for (const w of GROVER_ITEMS) {
    test(`marked item ${w}: every iteration count matches the golden case`, () => {
      for (let k = 0; k <= 3; k += 1) {
        const entry = findCase(G.grover_success, { N: 8, k });
        const p = groverProbability(w, k);
        assert.ok(near(p, entry.value, tolerance(G.grover_success)), `k = ${k}, p = ${p}`);
      }
    });
  }

  test('the parallel picture claims 1 with no query and misses k = 0', () => {
    const entry = findCase(G.grover_success, { N: 8, k: 0 });
    assert.ok(!near(groverParallel(8, 0), entry.value, tolerance(G.grover_success)));
  });

  test('two classical calls miss k = 0 and k = 1', () => {
    for (const k of [0, 1]) {
      const entry = findCase(G.grover_success, { N: 8, k });
      assert.ok(!near(groverClassical(8, 2), entry.value, tolerance(G.grover_success)));
    }
  });
});
