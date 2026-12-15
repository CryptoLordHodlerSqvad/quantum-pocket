import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  collisionDiameter,
  log10RutherfordOverThomson,
  rutherfordFractionBeyond,
  rutherfordPerSolidAngle,
  rutherfordScale,
  thomsonLog10FractionBeyond,
} from '../../src/engine/scattering.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH03_PATH = fileURLToPath(new URL('../../data/chapters/ch03.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch03 = JSON.parse(await readFile(CH03_PATH, 'utf8'));
const S = golden.scattering;
const E = ch03.experiment;

const DEG = Math.PI / 180;
const EXPERIMENT_RELATIVE = 2e-3;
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

const foil = {
  atomsPerCm3: E.atomsPerCm3,
  thickness: E.thickness,
  collisionDiameter: collisionDiameter(E.alphaCharge, E.nuclearCharge, E.energyMeV),
};
const scale = rutherfordScale(foil);
const WIDTH = E.multipleWidth * DEG;

describe('collision diameter', () => {
  test('gold alpha at 7.687 MeV matches the golden value', () => {
    assertRelative(foil.collisionDiameter, S.collision_diameter_gold.value, S.collision_diameter_gold.tolerance.relative);
  });

  test('gold alpha at 7.687 MeV matches the chapter value', () => {
    assertRelative(foil.collisionDiameter, E.collisionDiameter, EXPERIMENT_RELATIVE);
  });
});

describe('Rutherford fraction beyond 90 degrees', () => {
  const beyond = rutherfordFractionBeyond(Math.PI / 2, scale);

  test('matches the golden value', () => {
    assertRelative(beyond, S.fraction_beyond_90.value, S.fraction_beyond_90.tolerance.relative);
  });

  test('matches the chapter value', () => {
    assertRelative(beyond, E.beyond.fraction, EXPERIMENT_RELATIVE);
  });

  test('is between 8 and 9 alphas per million', () => {
    assert.ok(beyond * 1e6 > 8 && beyond * 1e6 < 9);
  });
});

describe('Rutherford differential rate', () => {
  test('times sin^4(angle/2) is constant over angle', () => {
    const reference = rutherfordPerSolidAngle(5 * DEG, foil) * Math.sin((5 * DEG) / 2) ** 4;
    for (const degrees of [30, 90, 150]) {
      const angle = degrees * DEG;
      assertRelative(rutherfordPerSolidAngle(angle, foil) * Math.sin(angle / 2) ** 4, reference, EXACT_RELATIVE);
    }
  });
});

describe('Thomson logarithm', () => {
  test('beyond 90 degrees matches the golden value', () => {
    assertRelative(
      thomsonLog10FractionBeyond(Math.PI / 2, WIDTH),
      S.thomson_log10_beyond_90.value,
      S.thomson_log10_beyond_90.tolerance.relative,
    );
  });

  test('beyond 90 degrees is finite and below -5000', () => {
    const value = thomsonLog10FractionBeyond(Math.PI / 2, WIDTH);
    assert.ok(Number.isFinite(value));
    assert.ok(value < -5000);
  });

  test('at the width itself is -log10(e)', () => {
    assertRelative(thomsonLog10FractionBeyond(WIDTH, WIDTH), -Math.LOG10E, EXACT_RELATIVE);
  });
});

describe('Rutherford over Thomson', () => {
  test('beyond 90 degrees is finite and above 5000 in base-10 logarithm', () => {
    const value = log10RutherfordOverThomson(Math.PI / 2, scale, WIDTH);
    assert.ok(Number.isFinite(value));
    assert.ok(value > 5000);
  });
});

describe('input validation', () => {
  test('zero angle, zero width, negative energy and NaN angle throw RangeError', () => {
    assert.throws(() => rutherfordFractionBeyond(0, scale), RangeError);
    assert.throws(() => thomsonLog10FractionBeyond(Math.PI / 2, 0), RangeError);
    assert.throws(() => collisionDiameter(2, 79, -1), RangeError);
    assert.throws(() => thomsonLog10FractionBeyond(NaN, WIDTH), RangeError);
  });
});
