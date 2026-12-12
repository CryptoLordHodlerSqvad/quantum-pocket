import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { crystalPeakColatitude, deBroglieWavelength, firstOrderThreshold } from '../../src/engine/waves.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH07_PATH = fileURLToPath(new URL('../../data/chapters/ch07.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch07 = JSON.parse(await readFile(CH07_PATH, 'utf8'));
const W = golden.waves;
const E = ch07.experiment;

const DEG = Math.PI / 180;
const ANGSTROM = 1e-10;
const SPACING = 2.15 * ANGSTROM;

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

describe('de Broglie wavelength', () => {
  test('at 54 V matches the golden value', () => {
    assertRelative(deBroglieWavelength(54), W.debroglie_54V.value, W.debroglie_54V.tolerance.relative);
  });

  test('at 54 V matches the chapter value in angstrom', () => {
    assert.ok(Math.abs(deBroglieWavelength(54) / ANGSTROM - E.wavelengthAngstrom) <= 0.005);
  });
});

describe('crystal peak colatitude', () => {
  test('matches every golden case in degrees', () => {
    for (const { voltage, value } of W.crystal_peak.cases) {
      const degrees = crystalPeakColatitude(voltage, SPACING) / DEG;
      assertRelative(degrees, value, W.crystal_peak.tolerance.relative);
    }
  });

  test('at 54 V is within 1 degree of the measured peak', () => {
    const degrees = crystalPeakColatitude(E.voltage, SPACING) / DEG;
    assert.ok(Math.abs(degrees - E.peakColatitudeDeg) < 1);
  });

  test('moves towards smaller angles as the voltage rises', () => {
    const at = (voltage) => crystalPeakColatitude(voltage, SPACING);
    assert.ok(at(40) > at(54));
    assert.ok(at(54) > at(66));
  });

  test('is null below the first-order threshold', () => {
    assert.equal(crystalPeakColatitude(30, SPACING), null);
  });

  test('just above the threshold is a number below PI/2', () => {
    const angle = crystalPeakColatitude(firstOrderThreshold(SPACING) * 1.001, SPACING);
    assert.equal(typeof angle, 'number');
    assert.ok(angle < Math.PI / 2);
  });
});

describe('first-order threshold', () => {
  test('matches the golden value', () => {
    const golden = W.first_order_threshold;
    assertRelative(firstOrderThreshold(SPACING), golden.value, golden.tolerance.relative);
  });

  test('matches the chapter value within 0.1 V', () => {
    assert.ok(Math.abs(firstOrderThreshold(SPACING) - E.firstOrderThresholdV) <= 0.1);
  });
});

describe('input validation', () => {
  test('zero, negative and NaN voltage and zero spacing throw RangeError', () => {
    assert.throws(() => deBroglieWavelength(0), RangeError);
    assert.throws(() => deBroglieWavelength(-1), RangeError);
    assert.throws(() => deBroglieWavelength(NaN), RangeError);
    assert.throws(() => crystalPeakColatitude(54, 0), RangeError);
    assert.throws(() => firstOrderThreshold(0), RangeError);
  });
});
