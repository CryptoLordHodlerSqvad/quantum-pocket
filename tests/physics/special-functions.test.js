import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { laguerre, legendre, factorial } from '../../src/engine/special-functions.js';
import {
  RYDBERG_ENERGY_EV,
  RYDBERG_CONSTANT_PER_M,
  BOHR_RADIUS_PM,
  PROTON_ELECTRON_MASS_RATIO,
} from '../../src/engine/constants.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));

const REL = 0;
const ABS = golden.special_functions.closed_forms.tolerance.absolute;

function assertClose(actual, expected, rel = REL, abs = ABS, label = '') {
  const bound = Math.max(rel * Math.abs(expected), abs);
  assert.ok(Math.abs(actual - expected) <= bound, `${label}: ${actual} vs ${expected}`);
}

const ALPHAS = [0, 1, 3];
const XS_LAGUERRE = [0, 0.5, 2, 7.3];
const XS_LEGENDRE = [-0.9, -0.3, 0, 0.4, 1];

describe('laguerre', () => {
  test('L_1^alpha(x) = 1 + alpha - x', () => {
    for (const alpha of ALPHAS) {
      for (const x of XS_LAGUERRE) {
        assertClose(laguerre(1, alpha, x), 1 + alpha - x, REL, ABS, `L1 alpha=${alpha} x=${x}`);
      }
    }
  });

  test('L_2^alpha(x) = x^2/2 - (alpha+2) x + (alpha+2)(alpha+1)/2', () => {
    for (const alpha of ALPHAS) {
      for (const x of XS_LAGUERRE) {
        const expected = (x * x) / 2 - (alpha + 2) * x + ((alpha + 2) * (alpha + 1)) / 2;
        assertClose(laguerre(2, alpha, x), expected, REL, ABS, `L2 alpha=${alpha} x=${x}`);
      }
    }
  });
});

describe('legendre', () => {
  test('P_1^1(x) = -sqrt(1 - x^2)', () => {
    for (const x of XS_LEGENDRE) {
      assertClose(legendre(1, 1, x), -Math.sqrt(1 - x * x), REL, ABS, `P11 x=${x}`);
    }
  });

  test('P_2^1(x) = -3 x sqrt(1 - x^2)', () => {
    for (const x of XS_LEGENDRE) {
      assertClose(legendre(2, 1, x), -3 * x * Math.sqrt(1 - x * x), REL, ABS, `P21 x=${x}`);
    }
  });

  test('P_2^2(x) = 3 (1 - x^2)', () => {
    for (const x of XS_LEGENDRE) {
      assertClose(legendre(2, 2, x), 3 * (1 - x * x), REL, ABS, `P22 x=${x}`);
    }
  });

  test('P_3^0(x) = (5 x^3 - 3 x) / 2', () => {
    for (const x of XS_LEGENDRE) {
      assertClose(legendre(3, 0, x), (5 * x ** 3 - 3 * x) / 2, REL, ABS, `P30 x=${x}`);
    }
  });

  test('P_3^3(x) = -15 (1 - x^2)^(3/2)', () => {
    for (const x of XS_LEGENDRE) {
      assertClose(legendre(3, 3, x), -15 * (1 - x * x) ** 1.5, REL, ABS, `P33 x=${x}`);
    }
  });
});

describe('factorial', () => {
  test('known values', () => {
    assert.equal(factorial(0), 1);
    assert.equal(factorial(5), 120);
    assert.equal(factorial(20), 2432902008176640000);
  });
});

describe('constants match golden.json', () => {
  const TOL = golden.constants;
  const cases = [
    ['rydberg_energy', RYDBERG_ENERGY_EV],
    ['rydberg_constant', RYDBERG_CONSTANT_PER_M],
    ['bohr_radius', BOHR_RADIUS_PM],
    ['proton_electron_mass_ratio', PROTON_ELECTRON_MASS_RATIO],
  ];
  for (const [name, actual] of cases) {
    test(name, () => {
      const { value, tolerance } = TOL[name];
      assertClose(actual, value, tolerance.relative, 0, name);
    });
  }
});
