import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as hydrogen from '../../src/engine/hydrogen.js';
import { PROTON_ELECTRON_MASS_RATIO } from '../../src/engine/constants.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const LIGHT_PATH = fileURLToPath(new URL('../../data/physics/light.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const light = JSON.parse(await readFile(LIGHT_PATH, 'utf8'));
const H = golden.hydrogen;

const MU = hydrogen.reducedMassRatio(PROTON_ELECTRON_MASS_RATIO);
const MIN_NM = light.visible_min_wavelength.value;
const MAX_NM = light.visible_max_wavelength.value;

describe('visible Balmer lines', () => {
  test('n = 3..6 are inside the visible range', () => {
    const lines = hydrogen.linesInRange(2, MIN_NM, MAX_NM, { mu: MU });
    assert.deepEqual(
      lines.map((line) => line.n),
      [3, 4, 5, 6],
    );
  });

  test('visible Balmer wavelengths match the golden values', () => {
    const lines = hydrogen.linesInRange(2, MIN_NM, MAX_NM, { mu: MU });
    const { absolute } = H.balmer_vacuum_reduced_mass.tolerance;
    lines.forEach((line, i) => {
      const expected = H.balmer_vacuum_reduced_mass.cases[i];
      assert.equal(line.n, expected.n);
      assert.ok(Math.abs(line.nm - expected.value) <= absolute, `${line.nm} vs ${expected.value}`);
    });
  });

  test('H-epsilon (n = 7) appears only when the cut is below 397 nm', () => {
    const lines = hydrogen.linesInRange(2, 395, MAX_NM, { mu: MU });
    assert.deepEqual(
      lines.map((line) => line.n),
      [3, 4, 5, 6, 7],
    );
  });

  test('Lyman lines are not visible', () => {
    assert.deepEqual(hydrogen.linesInRange(1, MIN_NM, MAX_NM, { mu: MU }), []);
  });
});
