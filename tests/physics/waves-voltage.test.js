import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { crystalPeakColatitude } from '../../src/engine/waves.js';
import { gratingVoltage, layerResonanceVoltage } from '../../src/engine/waves-voltage.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH07_PATH = fileURLToPath(new URL('../../data/chapters/ch07.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch07 = JSON.parse(await readFile(CH07_PATH, 'utf8'));
const W = golden.waves;

const DEG = Math.PI / 180;
const ANGSTROM = 1e-10;
const ROW = 2.15 * ANGSTROM;
const LAYER = 2.03 * ANGSTROM;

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

describe('grating voltage', () => {
  test('matches every golden case', () => {
    for (const { colatitude, value } of W.grating_voltage.cases) {
      assertRelative(gratingVoltage(colatitude * DEG, ROW), value, W.grating_voltage.tolerance.relative);
    }
  });

  test('is the inverse of the grating peak colatitude', () => {
    for (const theta of [20, 40, 70]) {
      const back = crystalPeakColatitude(gratingVoltage(theta * DEG, ROW), ROW);
      assertRelative(back, theta * DEG, 1e-12);
    }
  });

  test('the January step of chapter 7 gives its calculated 78 V within 1 V', () => {
    const step = ch07.steps.find((s) => s.id === 'january');
    const { experiment, params } = step;
    const voltage = gratingVoltage(experiment.collectorFixedDeg * DEG, experiment.rowSpacingAngstrom * ANGSTROM);
    assert.ok(Math.abs(voltage - params.voltage) < 1);
    assert.equal(params.angle, experiment.collectorFixedDeg);
    assert.equal(params.spacing, experiment.rowSpacingAngstrom);
  });

  test('colatitude 0, PI/2 and NaN throw RangeError', () => {
    assert.throws(() => gratingVoltage(0, ROW), RangeError);
    assert.throws(() => gratingVoltage(Math.PI / 2, ROW), RangeError);
    assert.throws(() => gratingVoltage(NaN, ROW), RangeError);
  });

  test('spacing 0 throws RangeError', () => {
    assert.throws(() => gratingVoltage(40 * DEG, 0), RangeError);
  });
});

describe('layer resonance voltage', () => {
  test('matches every golden case', () => {
    for (const { thirds, inner_potential: innerPotential, value } of W.layer_resonance.cases) {
      const voltage = layerResonanceVoltage(thirds / 3, ROW, LAYER, innerPotential);
      assertRelative(voltage, value, W.layer_resonance.tolerance.relative);
    }
  });

  test('the inner potential lowers the voltage by exactly its value', () => {
    const drop = layerResonanceVoltage(8 / 3, ROW, LAYER, 0) - layerResonanceVoltage(8 / 3, ROW, LAYER, 15);
    assert.ok(Math.abs(drop - 15) <= 1e-9);
  });

  test('order 0 throws RangeError', () => {
    assert.throws(() => layerResonanceVoltage(0, ROW, LAYER, 15), RangeError);
  });

  test('inner potential -1 and NaN throw RangeError', () => {
    assert.throws(() => layerResonanceVoltage(8 / 3, ROW, LAYER, -1), RangeError);
    assert.throws(() => layerResonanceVoltage(8 / 3, ROW, LAYER, NaN), RangeError);
  });
});
