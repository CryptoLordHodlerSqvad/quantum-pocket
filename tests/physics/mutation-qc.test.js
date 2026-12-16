import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';
import {
  deutschClassical,
  djDeterministicWorstCalls,
  djRandomized,
  groverParallel,
  groverClassical,
  shorUniformRegister,
  factorWithoutCheck,
} from '../fixtures/naive-qc.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const SEED = 83;
const TRIALS = 20000;
const QUANTUM_CALLS = 1;
const SIGMA_LIMIT = 4;

const tol = (entry) => entry.tolerance.absolute ?? 0;
const findCase = (entry, fields) =>
  entry.cases.find((c) => Object.entries(fields).every(([key, value]) => c[key] === value));

const ONE_BIT_FUNCTIONS = [() => 0, () => 1, (x) => x, (x) => 1 - x];

const parityOfMasked = (mask) => (x) => (x ^ mask) & 1;

/** Counts the balanced functions (random parity masks) that the k-call test calls 'constant'. */
function countConstantAnswers(n, k) {
  const stream = createStream(SEED, 'physics');
  let index = 0;
  const uniform = () => stream.at(index++);
  let constant = 0;
  for (let trial = 0; trial < TRIALS; trial += 1) {
    const mask = Math.floor(uniform() * 2 ** n);
    if (djRandomized(parityOfMasked(mask), n, k, uniform) === 'constant') constant += 1;
  }
  return constant;
}

describe('Deutsch: a classical bit cannot learn f(0) XOR f(1) in one call', () => {
  test('the naive guess is right half the time on every one-bit function', () => {
    for (const f of ONE_BIT_FUNCTIONS) {
      assert.ok(
        Math.abs(deutschClassical(f) - G.deutsch_classical_success.value) <=
          tol(G.deutsch_classical_success),
        `naive ${deutschClassical(f)}`,
      );
    }
  });

  test('the naive guess misses the quantum success of 1', () => {
    for (const f of ONE_BIT_FUNCTIONS) {
      assert.ok(Math.abs(deutschClassical(f) - G.deutsch_success.value) > tol(G.deutsch_success));
    }
  });
});

describe('Deutsch-Jozsa deterministic: the classical worst case grows as 2^(n-1) + 1', () => {
  const entry = findCase(G.deutsch_jozsa_deterministic_calls, { n: 6 });

  test('n = 6 needs the golden number of calls', () => {
    assert.equal(djDeterministicWorstCalls(6), entry.value);
  });

  test('n = 6 needs more than the quantum single call', () => {
    assert.ok(djDeterministicWorstCalls(6) > QUANTUM_CALLS);
  });
});

describe('Deutsch-Jozsa randomized: it almost wins, it does not win', () => {
  const bound = findCase(G.deutsch_jozsa_random_error_bound, { k: 11 });

  for (const n of [6, 12]) {
    test(`n = ${n}, k = 11: error on balanced f is the golden bound`, () => {
      const constant = countConstantAnswers(n, 11);
      const sigma = binomialSigma(TRIALS, bound.value);
      expectWithinSigma(constant, TRIALS * bound.value, sigma, SIGMA_LIMIT);
    });
  }

  test('n = 6, k = 1: one call cannot tell, so the success misses the quantum 1', () => {
    const error = countConstantAnswers(6, 1) / TRIALS;
    assert.equal(error, 1);
    assert.ok(Math.abs(1 - error - G.deutsch_jozsa_success.cases[0].value) > 0);
  });

  test('constant functions are never called balanced', () => {
    const stream = createStream(SEED, 'physics');
    let balanced = 0;
    for (let trial = 0; trial < TRIALS; trial += 1) {
      if (djRandomized(() => 0, 6, 11, () => stream.at(trial)) === 'balanced') balanced += 1;
    }
    assert.equal(balanced, 0);
  });
});

describe('Grover: classical search and the parallel picture miss the quantum success', () => {
  test('the parallel picture claims 1 with no query, the golden value is 1/8', () => {
    const entry = findCase(G.grover_success, { N: 8, k: 0 });
    assert.ok(Math.abs(groverParallel(8, 0) - entry.value) > tol(G.grover_success));
  });

  test('two classical calls give the golden 3/8', () => {
    assert.ok(
      Math.abs(groverClassical(8, 2) - G.grover_classical_two_calls.value) <=
        tol(G.grover_classical_two_calls),
    );
  });

  test('two classical calls stay below the quantum value after one oracle call', () => {
    const entry = findCase(G.grover_success, { N: 8, k: 1 });
    assert.ok(groverClassical(8, 2) < entry.value);
  });
});

describe('Shor register: no interference gives a flat distribution', () => {
  test('1/8 misses every golden outcome for a = 7, t = 3', () => {
    for (const c of G.shor_15_register.cases.filter((c) => c.a === 7)) {
      const naive = shorUniformRegister(7, 3, c.y);
      assert.ok(Math.abs(naive - c.value) > tol(G.shor_15_register), `y = ${c.y}`);
    }
  });
});

describe('Shor without the order check: the success comes partly by luck', () => {
  test('without the check the success is the golden 3/4 and misses the 1/2', () => {
    const success = G.shor_15_register.cases
      .filter((c) => c.a === 7)
      .reduce((sum, c) => sum + c.value * (factorWithoutCheck(7, 15, c.y, 3) !== null ? 1 : 0), 0);
    const withoutCheck = findCase(G.shor_15_success_without_check, { a: 7 });
    const withCheck = findCase(G.shor_15_success, { a: 7 });
    assert.ok(Math.abs(success - withoutCheck.value) <= tol(G.shor_15_success_without_check));
    assert.ok(Math.abs(success - withCheck.value) > tol(G.shor_15_success));
  });
});
