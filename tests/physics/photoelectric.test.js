import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  PLANCK_OVER_CHARGE,
  maxKineticEnergy,
  stoppingPotential,
  thresholdFrequency,
} from '../../src/engine/photoelectric.js';
import { ELECTRON_MASS, ELEMENTARY_CHARGE, SPEED_OF_LIGHT } from '../../src/engine/constants.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const P = golden.photoelectric;
const C = golden.constants;

const WORK_FUNCTION_EV = 2.28;
const RED_WAVELENGTH = 700e-9;
const NU_1 = SPEED_OF_LIGHT / 400e-9;
const NU_2 = SPEED_OF_LIGHT / 253.7e-9;
const ZERO_TOLERANCE = 1e-12;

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
 * Slope and intercept of the line through the two Millikan points at NU_1 and NU_2.
 * @returns {{ slope: number, intercept: number }}
 */
function millikanLine() {
  const v1 = stoppingPotential(NU_1, WORK_FUNCTION_EV);
  const v2 = stoppingPotential(NU_2, WORK_FUNCTION_EV);
  const slope = (v2 - v1) / (NU_2 - NU_1);
  return { slope, intercept: v1 - slope * NU_1 };
}

describe('constants', () => {
  test('elementary charge', () => {
    assertWithin(ELEMENTARY_CHARGE, C.elementary_charge.value, C.elementary_charge.tolerance);
  });

  test('electron mass', () => {
    assertWithin(ELECTRON_MASS, C.electron_mass.value, C.electron_mass.tolerance);
  });

  test('Planck over elementary charge', () => {
    assertWithin(PLANCK_OVER_CHARGE, P.planck_over_charge.value, P.planck_over_charge.tolerance);
  });
});

describe('maximum kinetic energy', () => {
  for (const c of P.max_kinetic_energy.cases) {
    test(`h nu - W at nu=${c.frequency} Hz, W=${c.work_function} eV`, () => {
      const kinetic = maxKineticEnergy(c.frequency, c.work_function);
      assertWithin(kinetic, c.value, P.max_kinetic_energy.tolerance);
    });
  }

  test('zero at the threshold is a number, not null', () => {
    const kinetic = maxKineticEnergy(thresholdFrequency(WORK_FUNCTION_EV), WORK_FUNCTION_EV);
    assert.notEqual(kinetic, null);
    assert.ok(Math.abs(kinetic) <= ZERO_TOLERANCE);
  });

  test('red light below the threshold gives null, and so does the stopping potential', () => {
    const nu = SPEED_OF_LIGHT / RED_WAVELENGTH;
    assert.equal(maxKineticEnergy(nu, WORK_FUNCTION_EV), null);
    assert.equal(stoppingPotential(nu, WORK_FUNCTION_EV), null);
  });
});

describe('threshold frequency', () => {
  for (const c of P.threshold_frequency.cases) {
    test(`W=${c.work_function} eV`, () => {
      assertWithin(thresholdFrequency(c.work_function), c.value, P.threshold_frequency.tolerance);
    });
  }
});

describe("Millikan's line", () => {
  test('slope is h / e', () => {
    assertWithin(millikanLine().slope, P.planck_over_charge.value, P.planck_over_charge.tolerance);
  });

  test('line extrapolated to zero frequency gives -W in volts', () => {
    assert.ok(Math.abs(millikanLine().intercept + WORK_FUNCTION_EV) <= ZERO_TOLERANCE);
  });
});

describe('input validation', () => {
  test('non-finite inputs, zero frequency and negative work function throw RangeError', () => {
    assert.throws(() => maxKineticEnergy(0, WORK_FUNCTION_EV), RangeError);
    assert.throws(() => maxKineticEnergy(NaN, WORK_FUNCTION_EV), RangeError);
    assert.throws(() => maxKineticEnergy(NU_1, -1), RangeError);
    assert.throws(() => stoppingPotential(0, WORK_FUNCTION_EV), RangeError);
    assert.throws(() => thresholdFrequency(-1), RangeError);
  });
});
