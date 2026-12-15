import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { thomasFermiFormFactor, unshiftedFraction } from '../../src/engine/compton.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const K = golden.compton.unshifted_fraction;

const PM = 1e-12;
const DEG = Math.PI / 180;
const EXACT_RELATIVE = 1e-12;
const SCATTER_PM = 70.8;
const ZS = [6, 13, 29, 47, 82];
const ANGLES_FALLING = [15, 45, 90, 135, 180];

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

/**
 * Momentum transfer q = 4 pi sin(theta/2) / lambda in 1/m.
 * @param {number} wavelengthPm
 * @param {number} angleDeg
 * @returns {number}
 */
function momentumTransfer(wavelengthPm, angleDeg) {
  return (4 * Math.PI * Math.sin((angleDeg * DEG) / 2)) / (wavelengthPm * PM);
}

describe('unshifted fraction against golden values', () => {
  for (const c of K.cases) {
    test(`Z ${c.Z} at ${c.wavelength} pm and ${c.angle} degrees`, () => {
      const fraction = unshiftedFraction(c.wavelength * PM, c.angle * DEG, c.Z);
      assertRelative(fraction, c.value, K.tolerance.relative);
    });
  }

  test('one at angle 0 for carbon and lead', () => {
    assertRelative(unshiftedFraction(SCATTER_PM * PM, 0, 6), 1, EXACT_RELATIVE);
    assertRelative(unshiftedFraction(SCATTER_PM * PM, 0, 82), 1, EXACT_RELATIVE);
  });

  test('form factor is one at q = 0', () => {
    assertRelative(thomasFermiFormFactor(0, 29), 1, EXACT_RELATIVE);
  });

  test('one electron gives F squared', () => {
    const F = thomasFermiFormFactor(momentumTransfer(SCATTER_PM, 90), 1);
    assertRelative(unshiftedFraction(SCATTER_PM * PM, 90 * DEG, 1), F * F, EXACT_RELATIVE);
  });

  test('grows strictly with atomic number at 70.8 pm and 90 degrees', () => {
    const values = ZS.map((Z) => unshiftedFraction(SCATTER_PM * PM, 90 * DEG, Z));
    for (let i = 1; i < values.length; i++) {
      assert.ok(values[i] > values[i - 1], `Z ${ZS[i]} not above Z ${ZS[i - 1]}`);
    }
  });

  test('falls strictly with angle for carbon', () => {
    const values = ANGLES_FALLING.map((angle) => unshiftedFraction(SCATTER_PM * PM, angle * DEG, 6));
    for (let i = 1; i < values.length; i++) {
      assert.ok(values[i] < values[i - 1], `${ANGLES_FALLING[i]} degrees not below ${ANGLES_FALLING[i - 1]}`);
    }
  });
});

describe('unshifted fraction input validation', () => {
  test('zero wavelength throws RangeError', () => {
    assert.throws(() => unshiftedFraction(0, 90 * DEG, 6), RangeError);
  });

  test('NaN angle throws RangeError', () => {
    assert.throws(() => unshiftedFraction(SCATTER_PM * PM, NaN, 6), RangeError);
  });

  test('atomic number 0 throws RangeError', () => {
    assert.throws(() => unshiftedFraction(SCATTER_PM * PM, 90 * DEG, 0), RangeError);
  });

  test('negative momentum transfer throws RangeError', () => {
    assert.throws(() => thomasFermiFormFactor(-1, 6), RangeError);
  });
});
