import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  modPow,
  gcd,
  continuedFractionDenominator,
  factorFromMeasurement,
} from '../../src/engine/shor-calculator.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const QC = golden.quantum_computer;

const N = 15;
const T = 3;

describe('modular arithmetic', () => {
  test('modPow by squaring', () => {
    assert.equal(modPow(7, 4, 15), 1);
    assert.equal(modPow(7, 2, 15), 4);
    assert.equal(modPow(14, 2, 15), 1);
  });

  test('modPow rejects invalid inputs', () => {
    assert.throws(() => modPow(2.5, 2, 15), RangeError);
    assert.throws(() => modPow(2, 2, 1), RangeError);
    assert.throws(() => modPow(2, -1, 15), RangeError);
  });

  test('gcd is non-negative', () => {
    assert.equal(gcd(48, 15), 3);
    assert.equal(gcd(0, 5), 5);
    assert.equal(gcd(-10, 15), 5);
  });
});

describe('continued fraction denominator', () => {
  test('convergent denominators of y/8 with bound 15', () => {
    assert.equal(continuedFractionDenominator(2, 8, 15), 4);
    assert.equal(continuedFractionDenominator(6, 8, 15), 4);
    assert.equal(continuedFractionDenominator(4, 8, 15), 2);
    assert.equal(continuedFractionDenominator(0, 8, 15), 1);
  });
});

describe('factor from measurement', () => {
  test('a = 7 with y = 2 gives a factor of 15', () => {
    const f = factorFromMeasurement(7, N, 2, T);
    assert.ok(f === 3 || f === 5);
    assert.equal(N % f, 0);
  });

  test('order check rejects r = 2 for a = 7', () => {
    assert.equal(factorFromMeasurement(7, N, 4, T), null);
  });

  test('a = 14 yields only trivial factors', () => {
    assert.equal(factorFromMeasurement(14, N, 4, T), null);
  });
});

describe('shor_15 success from the golden register', () => {
  const register = QC.shor_15_register.cases;

  for (const expected of QC.shor_15_success.cases) {
    test(`a = ${expected.a}`, () => {
      const success = register
        .filter((c) => c.a === expected.a)
        .reduce(
          (sum, c) =>
            sum + c.value * (factorFromMeasurement(c.a, N, c.y, c.t) !== null ? 1 : 0),
          0,
        );
      assert.ok(
        Math.abs(success - expected.value) <= QC.shor_15_success.tolerance.absolute,
        `success ${success}, golden ${expected.value}`,
      );
    });
  }
});
