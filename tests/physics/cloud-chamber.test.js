import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  ELECTRON_REST_ENERGY_MEV,
  PROTON_REST_ENERGY_MEV,
  kineticFromMomentum,
  momentumFromKinetic,
  momentumFromRigidity,
  trackRadiusCm,
} from '../../src/engine/cloud-chamber.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const CC = golden.cloud_chamber;

const RELATIVE_ROUND_TRIP = 1e-9;
const NEWTONIAN_TOLERANCE = 0.01;
const ROUND_TRIP_KINETIC = [0.3, 63];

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

describe('rest energies', () => {
  test('electron matches the golden value', () => {
    assertRelative(ELECTRON_REST_ENERGY_MEV, CC.rest_energy_electron.value, CC.rest_energy_electron.tolerance.relative);
  });

  test('proton matches the golden value', () => {
    assertRelative(PROTON_REST_ENERGY_MEV, CC.rest_energy_proton.value, CC.rest_energy_proton.tolerance.relative);
  });
});

describe('Anderson 1933 rigidity cases', () => {
  for (const c of CC.anderson.cases) {
    const relative = CC.anderson.tolerance.relative;
    test(`H rho = ${c.h_rho} gauss cm gives momentum ${c.momentum} MeV/c`, () => {
      assertRelative(momentumFromRigidity(c.h_rho), c.momentum, relative);
    });

    test(`H rho = ${c.h_rho} gauss cm gives the electron kinetic energy`, () => {
      const p = momentumFromRigidity(c.h_rho);
      assertRelative(kineticFromMomentum(p, ELECTRON_REST_ENERGY_MEV), c.electron_kinetic, relative);
    });

    test(`H rho = ${c.h_rho} gauss cm gives the proton kinetic energy`, () => {
      const p = momentumFromRigidity(c.h_rho);
      assertRelative(kineticFromMomentum(p, PROTON_REST_ENERGY_MEV), c.proton_kinetic, relative);
    });
  }
});

describe('track radius', () => {
  test('63 MeV/c at 15 000 gauss matches the golden radius', () => {
    const { momentum, field, value, tolerance } = CC.radius;
    assertRelative(trackRadiusCm(momentum, field), value, tolerance.relative);
  });
});

describe('kinetic and momentum round trip', () => {
  for (const kinetic of ROUND_TRIP_KINETIC) {
    for (const [name, restEnergy] of [
      ['electron', ELECTRON_REST_ENERGY_MEV],
      ['proton', PROTON_REST_ENERGY_MEV],
    ]) {
      test(`T = ${kinetic} MeV for the ${name}`, () => {
        assertRelative(kineticFromMomentum(momentumFromKinetic(kinetic, restEnergy), restEnergy), kinetic, RELATIVE_ROUND_TRIP);
      });
    }
  }
});

describe('relativistic momentum', () => {
  test('63 MeV electron momentum is about 63.5 MeV/c, not the Newtonian 8.0', () => {
    const relativistic = momentumFromKinetic(63, ELECTRON_REST_ENERGY_MEV);
    const newtonian = Math.sqrt(2 * 63 * ELECTRON_REST_ENERGY_MEV);
    assertRelative(relativistic, 63, NEWTONIAN_TOLERANCE);
    assert.ok(Math.abs(newtonian - 8.0) < 0.1, `newtonian ${newtonian}`);
  });

  test('zero kinetic energy gives zero momentum', () => {
    assert.equal(momentumFromKinetic(0, ELECTRON_REST_ENERGY_MEV), 0);
  });
});

describe('input validation', () => {
  test('non-positive or non-finite arguments throw RangeError', () => {
    assert.throws(() => trackRadiusCm(63, 0), RangeError);
    assert.throws(() => trackRadiusCm(-1, 15000), RangeError);
    assert.throws(() => momentumFromKinetic(63, 0), RangeError);
    assert.throws(() => momentumFromRigidity(NaN), RangeError);
  });
});
