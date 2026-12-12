import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PROTON_REST_ENERGY_MEV, kineticFromMomentum, momentumFromRigidity } from '../../src/engine/cloud-chamber.js';
import { AIR_DENSITY_G_PER_CM3, PROTON_CSDA_AIR, protonRangeAirCm } from '../../src/engine/range-air.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const R = golden.range_air;

const RELATIVE_EXACT = 1e-12;
const LOG_SPACED_STEPS = 50;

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

describe('proton CSDA range in air against PSTAR', () => {
  for (const c of R.csda.cases) {
    test(`kinetic ${c.kinetic} MeV, off the table grid`, () => {
      assertRelative(protonRangeAirCm(c.kinetic) * AIR_DENSITY_G_PER_CM3, c.value, R.csda.tolerance.relative);
    });
  }

  test('exact at a table row, 1 MeV', () => {
    assertRelative(protonRangeAirCm(1), 2.867e-3 / AIR_DENSITY_G_PER_CM3, RELATIVE_EXACT);
  });

  test('table rows are frozen', () => {
    assert.ok(Object.isFrozen(PROTON_CSDA_AIR));
    assert.ok(PROTON_CSDA_AIR.every((row) => Object.isFrozen(row)));
  });

  test('increases over 50 log-spaced energies from 0.1 to 5 MeV', () => {
    const ratio = (5 / 0.1) ** (1 / (LOG_SPACED_STEPS - 1));
    let previous = 0;
    for (let i = 0; i < LOG_SPACED_STEPS; i += 1) {
      const range = protonRangeAirCm(Math.min(5, 0.1 * ratio ** i));
      assert.ok(range > previous, `step ${i}: ${range} is not above ${previous}`);
      previous = range;
    }
  });
});

describe('outside the table', () => {
  test('returns null below 0.1 and above 5 MeV', () => {
    assert.equal(protonRangeAirCm(0.09), null);
    assert.equal(protonRangeAirCm(5.1), null);
  });

  test('throws RangeError for zero, negative and NaN energies', () => {
    assert.throws(() => protonRangeAirCm(0), RangeError);
    assert.throws(() => protonRangeAirCm(-1), RangeError);
    assert.throws(() => protonRangeAirCm(NaN), RangeError);
  });
});

describe('Anderson 1933 proton track', () => {
  const kinetic = kineticFromMomentum(momentumFromRigidity(R.anderson_proton.h_rho), PROTON_REST_ENERGY_MEV);
  const range = protonRangeAirCm(kinetic);

  test('range matches the golden value', () => {
    assertRelative(range, R.anderson_proton.value, R.anderson_proton.tolerance.relative);
  });

  test('is well below 1 cm, far shorter than the 5 cm visible track', () => {
    assert.ok(range < 1, `range ${range} cm is not below 1 cm`);
  });
});
