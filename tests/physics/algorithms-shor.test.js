import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { X, rotationY } from '../../src/engine/complex.js';
import { applyPermutation } from '../../src/engine/gates.js';
import { applyInverseQft } from '../../src/engine/qft.js';
import { factorFromMeasurement, modPow } from '../../src/engine/shor-calculator.js';
import {
  applyControlled,
  applyGate,
  basisProbabilities,
  createState,
} from '../../src/engine/statevector.js';
import { hadamardAll } from '../helpers/circuits.js';
import { classicalCopy } from '../fixtures/naive-qc-codes.js';
import {
  factorWithoutCheck,
  shorUniformRegister,
} from '../fixtures/naive-qc.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const N = 15;
const T = 3;
const COUNTING = [0, 1, 2];
const COUNTING_MASK = 2 ** T - 1;
const ORDER_CHECKED = [7, 11, 14];

const tol = (entry) => entry.tolerance.absolute ?? 0;
const findCase = (entry, fields) =>
  entry.cases.find((c) => Object.entries(fields).every(([key, value]) => c[key] === value));

/** Shor's circuit for N = 15: 4 work qubits (3..6) holding w, counting qubits 0..2 holding x. */
function shorCountingDistribution(a) {
  const state = createState(3 + 4);
  applyGate(state, X, 3);
  hadamardAll(state, COUNTING);
  applyPermutation(state, (i) => {
    const x = i & COUNTING_MASK;
    const w = i >> T;
    const next = w < N ? (w * modPow(a, x, N)) % N : w;
    return x + (next << T);
  });
  applyInverseQft(state, COUNTING);
  const probs = basisProbabilities(state);
  const distribution = new Array(2 ** T).fill(0);
  probs.forEach((p, i) => {
    distribution[i & COUNTING_MASK] += p;
  });
  return distribution;
}

/** |<a|b>|^2 for two interleaved (re, im) amplitude arrays of equal length. */
function overlapSquared(a, b) {
  let re = 0;
  let im = 0;
  for (let i = 0; i < a.length; i += 2) {
    re += a[i] * b[i] + a[i + 1] * b[i + 1];
    im += a[i] * b[i + 1] - a[i + 1] * b[i];
  }
  return re * re + im * im;
}

/** CNOT copy of cos(theta/2)|0> + sin(theta/2)|1> onto |0>, fidelity with |psi psi>. */
function cnotCopyFidelity(theta) {
  const copied = createState(2);
  applyGate(copied, rotationY(theta), 0);
  applyControlled(copied, X, 0, 1);
  const product = createState(2);
  applyGate(product, rotationY(theta), 0);
  applyGate(product, rotationY(theta), 1);
  return overlapSquared(product.amps, copied.amps);
}

describe('Shor N = 15 counting register matches the golden values', () => {
  for (const a of ORDER_CHECKED) {
    test(`a = ${a}: P(y) equals the golden register`, () => {
      const distribution = shorCountingDistribution(a);
      const cases = G.shor_15_register.cases.filter((c) => c.a === a);
      assert.equal(cases.length, 2 ** T);
      for (const c of cases) {
        assert.ok(
          Math.abs(distribution[c.y] - c.value) <= tol(G.shor_15_register),
          `a = ${a}, y = ${c.y}: ${distribution[c.y]} vs ${c.value}`,
        );
      }
    });

    test(`a = ${a}: success equals the golden calculator value`, () => {
      const distribution = shorCountingDistribution(a);
      const success = distribution.reduce(
        (sum, p, y) => sum + p * (factorFromMeasurement(a, N, y, T) !== null ? 1 : 0),
        0,
      );
      const expected = findCase(G.shor_15_success, { a });
      assert.ok(Math.abs(success - expected.value) <= tol(G.shor_15_success));
    });
  }

  test('a = 7: the naive uniform register misses every golden case', () => {
    const cases = G.shor_15_register.cases.filter((c) => c.a === 7);
    for (const c of cases) {
      const naive = shorUniformRegister(7, T, c.y);
      assert.ok(Math.abs(naive - c.value) > tol(G.shor_15_register), `y = ${c.y}`);
    }
  });

  test('a = 7: skipping the order check gives 3/4, not the checked 1/2', () => {
    const distribution = shorCountingDistribution(7);
    const withoutCheck = distribution.reduce(
      (sum, p, y) => sum + p * (factorWithoutCheck(7, N, y, T) !== null ? 1 : 0),
      0,
    );
    const expectedWithout = findCase(G.shor_15_success_without_check, { a: 7 });
    const expectedWith = findCase(G.shor_15_success, { a: 7 });
    assert.ok(
      Math.abs(withoutCheck - expectedWithout.value) <= tol(G.shor_15_success_without_check),
    );
    assert.ok(Math.abs(withoutCheck - expectedWith.value) > tol(G.shor_15_success));
  });
});

describe('CNOT copy fidelity matches the no-cloning golden values', () => {
  for (const c of G.cnot_copy_fidelity.cases) {
    test(`theta = ${c.theta}: fidelity equals the golden value`, () => {
      const fidelity = cnotCopyFidelity(c.theta);
      assert.ok(Math.abs(fidelity - c.value) <= tol(G.cnot_copy_fidelity));
      const c3 = Math.cos(c.theta / 2) ** 3 + Math.sin(c.theta / 2) ** 3;
      assert.ok(Math.abs(fidelity - c3 * c3) <= 1e-12);
    });
  }

  test('the classical copy misses every case with value < 1', () => {
    for (const c of G.cnot_copy_fidelity.cases.filter((c) => c.value < 1)) {
      assert.ok(Math.abs(classicalCopy(c.theta) - c.value) > tol(G.cnot_copy_fidelity));
    }
  });
});
