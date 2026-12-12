import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { collectorCurve, crystalPeakColatitude } from '../../src/engine/waves.js';

const CH07_PATH = fileURLToPath(new URL('../../data/chapters/ch07.json', import.meta.url));
const ch07 = JSON.parse(await readFile(CH07_PATH, 'utf8'));
const E = ch07.experiment;

const DEG = Math.PI / 180;
const ANGSTROM = 1e-10;

const model = {
  spacing: E.rowSpacingAngstrom * ANGSTROM,
  peakWidth: E.peakWidthDeg * DEG,
  centerVoltage: E.envelope.centerV,
  sigmaVoltage: E.envelope.sigmaV,
  peakToBackground: E.peakToBackground.clean,
};

const GRID_STEPS = 700;
const grid = Array.from({ length: GRID_STEPS + 1 }, (_, i) => (20 + i * 0.1) * DEG);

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
 * Beam term of the collector current: current minus the cos(colatitude) background.
 * @param {number} colatitude radians
 * @param {number} voltage volts
 * @returns {number}
 */
function beam(colatitude, voltage) {
  return collectorCurve(colatitude, voltage, model) - Math.cos(colatitude);
}

describe('collector current at 54 V', () => {
  const peak = crystalPeakColatitude(E.voltage, model.spacing);

  test('at the peak angle the ratio to the background is peakToBackground', () => {
    assertRelative(collectorCurve(peak, E.voltage, model) / Math.cos(peak), model.peakToBackground, 1e-12);
  });

  test('the beam maximum over 20..90 degrees sits at the peak angle within 0.1 degree', () => {
    let best = grid[0];
    for (const colatitude of grid) {
      if (beam(colatitude, E.voltage) > beam(best, E.voltage)) best = colatitude;
    }
    assert.ok(Math.abs(best - peak) / DEG <= 0.1, `${best / DEG} vs ${peak / DEG}`);
    assert.ok(Math.abs(peak / DEG - E.peakColatitudeDeg) < 1);
  });

  test('the beam is half its peak value at half the peak width either side', () => {
    const half = E.peakWidthDeg * DEG / 2;
    assertRelative(beam(peak - half, E.voltage), beam(peak, E.voltage) / 2, 1e-9);
    assertRelative(beam(peak + half, E.voltage), beam(peak, E.voltage) / 2, 1e-9);
  });

  test('the current is never below the background on the grid', () => {
    for (const colatitude of grid) {
      assert.ok(collectorCurve(colatitude, E.voltage, model) >= Math.cos(colatitude));
    }
  });
});

describe('collector current below threshold', () => {
  test('at 30 V equals the cos(colatitude) background', () => {
    for (const degrees of [20, 50, 80]) {
      const colatitude = degrees * DEG;
      assert.equal(collectorCurve(colatitude, 30, model), Math.cos(colatitude));
    }
  });
});

describe('collector peak across voltages', () => {
  test('the relative peak height is largest at 54 V among 40, 54 and 66 V', () => {
    const height = (voltage) => {
      const peakAngle = crystalPeakColatitude(voltage, model.spacing);
      return collectorCurve(peakAngle, voltage, model) / Math.cos(peakAngle) - 1;
    };
    assert.ok(height(54) > height(40));
    assert.ok(height(54) > height(66));
  });
});

describe('collector input validation', () => {
  test('colatitude outside [0, PI/2] throws RangeError', () => {
    assert.throws(() => collectorCurve(-0.1, 54, model), RangeError);
    assert.throws(() => collectorCurve(2, 54, model), RangeError);
  });

  test('peakToBackground below 1 and sigmaVoltage 0 throw RangeError', () => {
    assert.throws(() => collectorCurve(0.5, 54, { ...model, peakToBackground: 0.5 }), RangeError);
    assert.throws(() => collectorCurve(0.5, 54, { ...model, sigmaVoltage: 0 }), RangeError);
  });
});
