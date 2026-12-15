import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { comptonShift, comptonWavelength, scatteredWavelength } from '../../src/engine/compton.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const C = golden.constants;
const K = golden.compton;

const PM = 1e-12;
const DEG = Math.PI / 180;
const CARBON_ATOM_MASS = 12 * 1.66053906892e-27;
const ZERO_PM = 1e-3 * PM;
const EXACT_RELATIVE = 1e-12;

/**
 * Asserts a float within a relative tolerance of the expected value.
 * @param {number} actual
 * @param {number} expected
 * @param {number} relative
 */
function assertRelative(actual, expected, relative) {
  const bound = relative * Math.abs(expected);
  assert.ok(Math.abs(actual - expected) <= bound, `${actual} vs ${expected} (bound ${bound})`);
}

describe('Compton wavelength', () => {
  test('electron Compton wavelength matches the golden value', () => {
    assertRelative(comptonWavelength(), C.compton_wavelength.value, C.compton_wavelength.tolerance.relative);
  });
});

describe('Compton shift', () => {
  for (const c of K.shift.cases) {
    test(`electron at ${c.angle} degrees`, () => {
      assertRelative(comptonShift(c.angle * DEG) / PM, c.value, K.shift.tolerance.relative);
    });
  }

  test('zero at angle 0', () => {
    assert.equal(comptonShift(0), 0);
  });

  test('twice the Compton wavelength at 180 degrees', () => {
    assertRelative(comptonShift(Math.PI), 2 * comptonWavelength(), EXACT_RELATIVE);
  });

  test('whole carbon atom at 90 degrees is below 1e-3 pm', () => {
    assert.ok(comptonShift(Math.PI / 2, CARBON_ATOM_MASS) < ZERO_PM);
  });
});

describe('molybdenum K alpha scattered at 90 degrees', () => {
  for (const c of K.molybdenum_ka_at_90.cases) {
    test(`${c.wavelength} pm at ${c.angle} degrees`, () => {
      const scattered = scatteredWavelength(c.wavelength * PM, c.angle * DEG) / PM;
      assertRelative(scattered, c.value, K.molybdenum_ka_at_90.tolerance.relative);
    });
  }
});

describe('input validation', () => {
  test('zero mass and NaN angle throw RangeError', () => {
    assert.throws(() => comptonWavelength(0), RangeError);
    assert.throws(() => comptonShift(NaN), RangeError);
    assert.throws(() => scatteredWavelength(0, 0), RangeError);
  });
});
