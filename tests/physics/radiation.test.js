import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  LAWS,
  perWavelength,
  peakWavelength,
  planck,
  rayleighJeans,
  signalRatio,
} from '../../src/engine/radiation.js';
import {
  BOLTZMANN_CONSTANT,
  PLANCK_CONSTANT,
  SPEED_OF_LIGHT,
} from '../../src/engine/constants.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const R = golden.radiation;

const SIMPSON_STEPS = 4000;
const X_MIN = 1e-6;
const X_MAX = 60;
const PEAK_TEMPERATURES = [300, 1273.15, 5772];
const STEFAN_TEMPERATURES = [1000, 5772];
const LAW_KEYS = { planck: 'planck', wien: 'wien', rayleigh_jeans: 'rayleighJeans' };
const GOLDEN_SECTION_MAX_ITERATIONS = 200;
const GOLDEN_SECTION_TOLERANCE = 1e-12;
const INVERSE_PHI = (Math.sqrt(5) - 1) / 2;

/**
 * Asserts a float against a tolerance object: exact, relative (fraction of expected) or absolute.
 * @param {number} actual
 * @param {number} expected
 * @param {{ exact?: boolean, relative?: number, absolute?: number }} tolerance
 */
function assertWithin(actual, expected, tolerance) {
  let bound = tolerance.absolute ?? 0;
  if (tolerance.relative !== undefined) bound = tolerance.relative * Math.abs(expected);
  assert.ok(Math.abs(actual - expected) <= bound, `${actual} vs ${expected} (bound ${bound})`);
}

/**
 * Composite Simpson rule on [a, b] with an even number of intervals.
 * @param {(x: number) => number} f
 * @param {number} a
 * @param {number} b
 * @param {number} steps even
 * @returns {number}
 */
function simpson(f, a, b, steps) {
  const h = (b - a) / steps;
  let sum = f(a) + f(b);
  for (let i = 1; i < steps; i += 1) sum += (i % 2 === 1 ? 4 : 2) * f(a + i * h);
  return (sum * h) / 3;
}

/**
 * Golden-section search for the maximum of a unimodal function on [lo, hi].
 * @param {(x: number) => number} f
 * @param {number} lo
 * @param {number} hi
 * @returns {number}
 */
function argmax(f, lo, hi) {
  let a = lo;
  let b = hi;
  let c = b - INVERSE_PHI * (b - a);
  let d = a + INVERSE_PHI * (b - a);
  let fc = f(c);
  let fd = f(d);
  for (
    let i = 0;
    i < GOLDEN_SECTION_MAX_ITERATIONS && (b - a) / ((a + b) / 2) > GOLDEN_SECTION_TOLERANCE;
    i += 1
  ) {
    if (fc > fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - INVERSE_PHI * (b - a);
      fc = f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + INVERSE_PHI * (b - a);
      fd = f(d);
    }
  }
  return (a + b) / 2;
}

describe('constants', () => {
  test('Planck constant', () => {
    assertWithin(PLANCK_CONSTANT, R.planck_constant.value, R.planck_constant.tolerance);
  });

  test('speed of light', () => {
    assertWithin(SPEED_OF_LIGHT, R.speed_of_light.value, R.speed_of_light.tolerance);
  });

  test('Boltzmann constant', () => {
    assertWithin(BOLTZMANN_CONSTANT, R.boltzmann_constant.value, R.boltzmann_constant.tolerance);
  });
});

describe('Rubens-Kurlbaum net-signal ratios', () => {
  for (const [key, lawName] of Object.entries(LAW_KEYS)) {
    const entry = R[`rubens_kurlbaum_${key}`];
    for (const c of entry.cases) {
      test(`${lawName} at T=${c.temperature} K`, () => {
        const options = { thermopile: c.thermopile, reference: c.reference };
        const ratio = signalRatio(LAWS[lawName], c.wavelength, c.temperature, options);
        assertWithin(ratio, c.value, entry.tolerance);
      });
    }
  }

  for (const lawName of Object.values(LAW_KEYS)) {
    test(`reference ratio is 1 for ${lawName}`, () => {
      assert.equal(signalRatio(LAWS[lawName], 51.2e-6, 1273.15), 1);
    });
  }
});

describe('limits', () => {
  const T = 300;

  test('Planck over Rayleigh-Jeans at small x', () => {
    const { x, value } = R.planck_over_rayleigh_jeans.cases[0];
    const nu = (x * BOLTZMANN_CONSTANT * T) / PLANCK_CONSTANT;
    const ratio = planck(nu, T) / rayleighJeans(nu, T);
    assertWithin(ratio, value, R.planck_over_rayleigh_jeans.tolerance);
  });

  test('Planck over Wien at large x', () => {
    const { x, value } = R.planck_over_wien.cases[0];
    const nu = (x * BOLTZMANN_CONSTANT * T) / PLANCK_CONSTANT;
    const ratio = planck(nu, T) / LAWS.wien(nu, T);
    assertWithin(ratio, value, R.planck_over_wien.tolerance);
  });
});

describe('peak wavelength', () => {
  const b = R.wien_displacement.value;

  for (const T of PEAK_TEMPERATURES) {
    test(`peak wavelength times T is Wien's constant at T=${T} K`, () => {
      assertWithin(peakWavelength(T) * T, b, R.wien_displacement.tolerance);
    });

    test(`Planck u_lambda maximum at peakWavelength, T=${T} K`, () => {
      const found = argmax((lambda) => perWavelength(planck, lambda, T), (0.2 * b) / T, (5 * b) / T);
      assert.ok(Math.abs(found - peakWavelength(T)) <= 1e-6 * peakWavelength(T));
    });

    test(`Wien u_lambda maximum at the same wavelength, T=${T} K`, () => {
      const found = argmax((lambda) => perWavelength(LAWS.wien, lambda, T), (0.2 * b) / T, (5 * b) / T);
      assert.ok(Math.abs(found - peakWavelength(T)) <= 1e-2 * peakWavelength(T));
    });
  }
});

describe('Stefan-Boltzmann constant', () => {
  for (const T of STEFAN_TEMPERATURES) {
    test(`integral of u_nu over frequency divided by T^4 at T=${T} K`, () => {
      const scale = (BOLTZMANN_CONSTANT * T) / PLANCK_CONSTANT;
      const integral = simpson((x) => planck(x * scale, T) * scale, X_MIN, X_MAX, SIMPSON_STEPS);
      assertWithin(integral / T ** 4, R.radiation_constant.value, R.radiation_constant.tolerance);
    });
  }
});

describe('input validation', () => {
  test('non-positive or non-finite inputs throw RangeError', () => {
    assert.throws(() => planck(-1, 300), RangeError);
    assert.throws(() => planck(1e12, 0), RangeError);
    assert.throws(() => signalRatio(planck, 0, 1000), RangeError);
    assert.throws(() => planck(NaN, 300), RangeError);
  });
});
