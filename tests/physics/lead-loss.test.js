import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { assertRelative } from '../helpers/assert.js';
import { ELECTRON_REST_ENERGY_MEV } from '../../src/engine/cloud-chamber.js';
import {
  LEAD_DENSITY_G_PER_CM3,
  LEAD_MIN_IONIZATION_MEV_CM2_PER_G,
  LEAD_RADIATION_LENGTH_G_PER_CM2,
  electronEnergyAfterLeadMeV,
} from '../../src/engine/lead-loss.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const LL = golden.lead_loss;

const RELATIVE_ROUND_TRIP = 1e-12;
const ENERGIES_MEV = [1, 20, 63, 500];
const THICKNESSES_CM = [0.1, 0.6, 2];

describe('lead constants', () => {
  const [constants] = LL.constants.cases;

  test('density matches the golden value', () => {
    assertRelative(LEAD_DENSITY_G_PER_CM3, constants.density, LL.constants.tolerance.relative);
  });

  test('radiation length in g/cm^2 matches the golden value', () => {
    assertRelative(LEAD_RADIATION_LENGTH_G_PER_CM2, constants.radiation_length, LL.constants.tolerance.relative);
  });

  test('minimum ionisation matches the golden value', () => {
    assertRelative(LEAD_MIN_IONIZATION_MEV_CM2_PER_G, constants.min_ionization, LL.constants.tolerance.relative);
  });
});

describe('electron energy after lead', () => {
  for (const c of LL.electron_exit.cases) {
    test(`E0 = ${c.energy} MeV after ${c.thickness} cm gives ${c.value} MeV`, () => {
      assertRelative(electronEnergyAfterLeadMeV(c.energy, c.thickness), c.value, LL.electron_exit.tolerance.relative);
    });
  }

  test('zero thickness returns the input energy', () => {
    for (const energy of ENERGIES_MEV) {
      assertRelative(electronEnergyAfterLeadMeV(energy, 0), energy, RELATIVE_ROUND_TRIP);
    }
  });

  test('the energy never grows across the plate', () => {
    for (const energy of ENERGIES_MEV) {
      for (const thickness of THICKNESSES_CM) {
        assert.ok(electronEnergyAfterLeadMeV(energy, thickness) <= energy, `${energy} MeV after ${thickness} cm`);
      }
    }
  });

  test('the electron never drops below its rest energy', () => {
    assert.equal(electronEnergyAfterLeadMeV(ELECTRON_REST_ENERGY_MEV, 2), ELECTRON_REST_ENERGY_MEV);
  });
});

describe('input validation', () => {
  test('energy below the electron rest energy, NaN, or negative thickness throw RangeError', () => {
    assert.throws(() => electronEnergyAfterLeadMeV(0.1, 0.6), RangeError);
    assert.throws(() => electronEnergyAfterLeadMeV(NaN, 0.6), RangeError);
    assert.throws(() => electronEnergyAfterLeadMeV(10, -1), RangeError);
  });
});
