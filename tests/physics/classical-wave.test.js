import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chargingTime } from '../../src/engine/classical-wave.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const W = golden.classical_wave.charging_time;

const RELATIVE_EXACT = 1e-12;
const ERG_TO_JOULE = 1e-7;
const CGS_INTENSITY_TO_SI = 1e-3;
const CM2_TO_M2 = 1e-4;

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

describe('classical charging time', () => {
  for (const c of W.cases) {
    test(`E = ${c.energy} erg, I = ${c.intensity}, sigma = ${c.cross_section} cm^2 matches the golden value`, () => {
      assertRelative(chargingTime(c.energy, c.intensity, c.cross_section), c.value, W.tolerance.relative);
    });
  }

  test('SI units give the same seconds as CGS', () => {
    for (const c of W.cases) {
      const si = chargingTime(
        c.energy * ERG_TO_JOULE,
        c.intensity * CGS_INTENSITY_TO_SI,
        c.cross_section * CM2_TO_M2,
      );
      assertRelative(si, c.value, RELATIVE_EXACT);
    }
  });

  test('doubling the intensity halves the time', () => {
    const [c] = W.cases;
    assertRelative(
      chargingTime(c.energy, 2 * c.intensity, c.cross_section),
      chargingTime(c.energy, c.intensity, c.cross_section) / 2,
      RELATIVE_EXACT,
    );
  });
});

describe('input validation', () => {
  test('zero energy, negative intensity and NaN cross section throw RangeError', () => {
    assert.throws(() => chargingTime(0, 1, 1), RangeError);
    assert.throws(() => chargingTime(1, -1, 1), RangeError);
    assert.throws(() => chargingTime(1, 1, NaN), RangeError);
  });
});
