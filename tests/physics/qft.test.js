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
  probability,
  norm,
} from '../../src/engine/statevector.js';
import { applyQft, applyInverseQft } from '../../src/engine/qft.js';
import { H, X, Z, phase, rotationY } from '../../src/engine/complex.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const SEED = 84;
const TOLERANCE = 1e-12;

function basisState(n, index) {
  const s = createState(n);
  s.amps[0] = 0;
  s.amps[2 * index] = 1;
  return s;
}

function scrambledState(n, seed) {
  const r = createStream(seed, 'physics');
  const s = createState(n);
  for (let q = 0; q < n; q += 1) {
    applyGate(s, rotationY(r.at(q) * 2 * Math.PI), q);
    applyGate(s, H, q);
  }
  for (let q = 0; q < n - 1; q += 1) {
    applyControlled(s, phase(r.at(n + q) * 2 * Math.PI), q, q + 1);
    applyControlled(s, Z, q + 1, q);
  }
  applyControlled(s, X, 0, n - 1);
  return s;
}

function ampsOf(state) {
  return Array.from({ length: 2 ** state.n }, (_, i) => ({
    re: state.amps[2 * i],
    im: state.amps[2 * i + 1],
  }));
}

function innerProduct(a, b) {
  return a.reduce(
    (acc, x, i) => ({
      re: acc.re + x.re * b[i].re + x.im * b[i].im,
      im: acc.im + x.re * b[i].im - x.im * b[i].re,
    }),
    { re: 0, im: 0 },
  );
}

describe('QFT matrix on n = 3', () => {
  const dim = 8;
  const outputs = Array.from({ length: dim }, (_, x) =>
    ampsOf(applyQft(basisState(3, x), [0, 1, 2])),
  );

  test('QFT|x> has amplitude exp(2 pi i x y / 8) / sqrt 8 at every y', () => {
    outputs.forEach((vec, x) => {
      vec.forEach((a, y) => {
        const angle = (2 * Math.PI * x * y) / dim;
        const scale = 1 / Math.sqrt(dim);
        assert.ok(Math.abs(a.re - scale * Math.cos(angle)) <= TOLERANCE, `re x=${x} y=${y}`);
        assert.ok(Math.abs(a.im - scale * Math.sin(angle)) <= TOLERANCE, `im x=${x} y=${y}`);
      });
    });
  });

  test('the 8 output vectors are orthonormal', () => {
    outputs.forEach((u, i) => {
      outputs.forEach((v, j) => {
        const ip = innerProduct(u, v);
        const expected = i === j ? 1 : 0;
        assert.ok(Math.abs(ip.re - expected) <= TOLERANCE, `re ${i},${j}`);
        assert.ok(Math.abs(ip.im) <= TOLERANCE, `im ${i},${j}`);
      });
    });
  });
});

describe('QFT of |0...0> against the golden values', () => {
  G.qft_zero_uniform.cases.forEach(({ n, value }) => {
    test(`n = ${n}: every basis string has probability ${value}`, () => {
      const qubits = Array.from({ length: n }, (_, k) => k);
      const s = applyQft(createState(n), qubits);
      basisProbabilities(s).forEach((p, y) => {
        assert.ok(Math.abs(p - value) <= G.qft_zero_uniform.tolerance.absolute, `y=${y}`);
      });
    });
  });
});

describe('inverse QFT', () => {
  test('applyInverseQft after applyQft restores a random 5-qubit state', () => {
    const qubits = [0, 1, 2, 3, 4];
    const s = scrambledState(5, SEED);
    const before = ampsOf(s);
    applyInverseQft(applyQft(s, qubits), qubits);
    ampsOf(s).forEach((a, i) => {
      assert.ok(Math.abs(a.re - before[i].re) <= TOLERANCE, `re ${i}`);
      assert.ok(Math.abs(a.im - before[i].im) <= TOLERANCE, `im ${i}`);
    });
    assert.ok(Math.abs(norm(s) - 1) <= TOLERANCE);
  });
});

describe('QFT on a sub-register', () => {
  test('QFT on [1, 2, 3] leaves the probabilities of qubits 0 and 4 unchanged', () => {
    const s = scrambledState(5, SEED);
    const outer = [0, 4].map((q) => [probability(s, q, 0), probability(s, q, 1)]);
    applyQft(s, [1, 2, 3]);
    [0, 4].forEach((q, k) => {
      assert.ok(Math.abs(probability(s, q, 0) - outer[k][0]) <= TOLERANCE, `q${q} p0`);
      assert.ok(Math.abs(probability(s, q, 1) - outer[k][1]) <= TOLERANCE, `q${q} p1`);
    });
  });
});

describe('QFT register validation', () => {
  test('empty, out-of-range and repeated registers throw RangeError', () => {
    assert.throws(() => applyQft(createState(3), []), RangeError);
    assert.throws(() => applyInverseQft(createState(3), []), RangeError);
    assert.throws(() => applyQft(createState(3), [0, 3]), RangeError);
    assert.throws(() => applyInverseQft(createState(3), [0, 0]), RangeError);
  });
});
