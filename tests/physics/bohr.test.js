import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { BOHR_RADIUS_PM, FINE_STRUCTURE_CONSTANT } from '../../src/engine/constants.js';
import {
  CLASSICAL_ELECTRON_RADIUS_PM,
  orbitRadiusPm,
  orbitSpeed,
  spiralFallTime,
  spiralRadiusPm,
} from '../../src/engine/bohr.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const C = golden.constants;
const B = golden.bohr;

const RELATIVE_EXACT = 1e-12;
const RELATIVE_CUBE_ROOT = 1e-9;
const STEPS = 10;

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

describe('fine-structure constant', () => {
  test('matches the golden value', () => {
    assertRelative(FINE_STRUCTURE_CONSTANT, C.fine_structure.value, C.fine_structure.tolerance.relative);
  });
});

describe('Bohr orbit radius', () => {
  for (const c of B.orbit_radius.cases) {
    test(`n = ${c.n}`, () => {
      assertRelative(orbitRadiusPm(c.n), c.value, B.orbit_radius.tolerance.relative);
    });
  }

  test('halves for Z = 2 at n = 1', () => {
    assertRelative(orbitRadiusPm(1, { Z: 2 }), orbitRadiusPm(1) / 2, RELATIVE_EXACT);
  });
});

describe('Bohr orbit speed', () => {
  test('n = 1 matches the golden value', () => {
    assertRelative(orbitSpeed(1), B.orbit_speed_n1.value, B.orbit_speed_n1.tolerance.relative);
  });

  test('halves from n = 1 to n = 2', () => {
    assertRelative(orbitSpeed(2), orbitSpeed(1) / 2, RELATIVE_EXACT);
  });
});

describe('classical spiral fall', () => {
  test('fall time from a0 matches the golden value', () => {
    assertRelative(spiralFallTime(), B.spiral_fall_time.value, B.spiral_fall_time.tolerance.relative);
  });

  test('classical electron radius is alpha^2 a0', () => {
    assertRelative(CLASSICAL_ELECTRON_RADIUS_PM, FINE_STRUCTURE_CONSTANT ** 2 * BOHR_RADIUS_PM, RELATIVE_EXACT);
  });

  test('starts at a0', () => {
    assertRelative(spiralRadiusPm(0), BOHR_RADIUS_PM, RELATIVE_EXACT);
  });

  test('is a0 times 0.5^(1/3) at half the fall time', () => {
    const half = spiralFallTime() / 2;
    assertRelative(spiralRadiusPm(half), BOHR_RADIUS_PM * 0.5 ** (1 / 3), RELATIVE_CUBE_ROOT);
  });

  test('is zero at the fall time and after', () => {
    const fall = spiralFallTime();
    assert.equal(spiralRadiusPm(fall), 0);
    assert.equal(spiralRadiusPm(2 * fall), 0);
  });

  test('decreases over 10 equal time steps', () => {
    const step = spiralFallTime() / STEPS;
    let previous = Infinity;
    for (let i = 0; i < STEPS; i += 1) {
      const radius = spiralRadiusPm(i * step);
      assert.ok(radius < previous, `step ${i}: ${radius} is not below ${previous}`);
      previous = radius;
    }
  });
});

describe('input validation', () => {
  test('bad principal quantum numbers throw RangeError', () => {
    assert.throws(() => orbitRadiusPm(0), RangeError);
    assert.throws(() => orbitSpeed(1.5), RangeError);
  });

  test('negative time and zero start radius throw RangeError', () => {
    assert.throws(() => spiralRadiusPm(-1), RangeError);
    assert.throws(() => spiralFallTime(0), RangeError);
  });
});
