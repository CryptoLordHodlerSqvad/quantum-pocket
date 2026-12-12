import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  createCounts,
  detectPhotons,
  detectorProbability,
  distinguishability,
  machZehnder,
  visibility,
} from '../../src/engine/interferometer.js';
import { probability } from '../../src/engine/statevector.js';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH11_PATH = fileURLToPath(new URL('../../data/chapters/ch11.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch11 = JSON.parse(await readFile(CH11_PATH, 'utf8'));
const G = golden.interferometer;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;

const TOLERANCE = 1e-12;
const SEED = 11;
const PHOTONS = 20000;
const DEG = Math.PI / 180;
const DUALITY_MARKERS = [0, 15, 45, 75, 90];
const FORM_MARKERS = [0, 30, 60, 90];
const FORM_PHASES = [0, 45, 120, 180];

describe('fringe and detector probability', () => {
  test('detectorProbability matches every golden fringe case', () => {
    for (const { markerDeg, phaseDeg, value } of G.fringe.cases) {
      const p = detectorProbability(phaseDeg * DEG, markerDeg * DEG);
      assert.ok(Math.abs(p - value) <= G.fringe.tolerance.absolute);
    }
  });

  test('visibility and distinguishability match every golden case', () => {
    for (const { markerDeg, value } of G.visibility.cases) {
      assert.ok(Math.abs(visibility(markerDeg * DEG) - value) <= G.visibility.tolerance.absolute);
    }
    for (const { markerDeg, value } of G.distinguishability.cases) {
      const d = distinguishability(markerDeg * DEG);
      assert.ok(Math.abs(d - value) <= G.distinguishability.tolerance.absolute);
    }
  });

  test('V^2 + D^2 equals the duality sum for a pure marker', () => {
    for (const markerDeg of DUALITY_MARKERS) {
      const v = visibility(markerDeg * DEG);
      const d = distinguishability(markerDeg * DEG);
      assert.ok(Math.abs(v * v + d * d - G.duality_sum.value) <= G.duality_sum.tolerance.absolute);
    }
  });

  test('detectorProbability equals (1 + V cos phase) / 2 for markers in 0..90 deg', () => {
    for (const markerDeg of FORM_MARKERS) {
      for (const phaseDeg of FORM_PHASES) {
        const v = visibility(markerDeg * DEG);
        const expected = (1 + v * Math.cos(phaseDeg * DEG)) / 2;
        const p = detectorProbability(phaseDeg * DEG, markerDeg * DEG);
        assert.ok(Math.abs(p - expected) <= TOLERANCE);
      }
    }
  });

  test('sign of the fringe: 90 deg marker gives 0.5 and 60 deg gives 0.75 at zero phase', () => {
    assert.ok(Math.abs(detectorProbability(0, 90 * DEG) - 0.5) <= TOLERANCE);
    assert.ok(Math.abs(detectorProbability(0, 60 * DEG) - 0.75) <= TOLERANCE);
  });

  test('D1 and D2 probabilities sum to 1', () => {
    const state = machZehnder(120 * DEG, 30 * DEG);
    const sum = probability(state, 0, 0) + probability(state, 0, 1);
    assert.ok(Math.abs(sum - 1) <= TOLERANCE);
  });

  test('zero marker: 180 deg phase gives 0 and 120 deg gives 0.25 (catches |cos| and unit errors)', () => {
    assert.ok(Math.abs(detectorProbability(0, 180 * DEG)) <= TOLERANCE);
    assert.ok(Math.abs(detectorProbability(0, 120 * DEG) - 0.25) <= TOLERANCE);
  });

  test('marker and phase are not swapped: 60 deg marker with 30 deg phase', () => {
    const expected = (1 + Math.cos(30 * DEG) * 0.5) / 2;
    assert.ok(Math.abs(expected - 0.7165063509461097) <= TOLERANCE);
    assert.ok(Math.abs(detectorProbability(60 * DEG, 30 * DEG) - expected) <= TOLERANCE);
  });
});

describe('chapter 11 experiment', () => {
  test('visibility at the experiment marker matches the ideal value', () => {
    const { phiDeg, visibilityIdeal } = ch11.experiment;
    assert.ok(Math.abs(visibility(phiDeg * DEG) - visibilityIdeal) <= 5e-4);
  });
});

describe('photon detection', () => {
  test('20000 photons at 45 deg marker and zero phase: clicks add up and D1 matches the fringe', () => {
    const stream = createStream(SEED, 'physics');
    const counts = detectPhotons(createCounts(), 0, 45 * DEG, PHOTONS, stream);
    assert.equal(counts.d1 + counts.d2, counts.photons);
    assert.equal(counts.photons, PHOTONS);
    const p = G.fringe.cases.find((c) => c.markerDeg === 45 && c.phaseDeg === 0).value;
    expectWithinSigma(counts.d1, PHOTONS * p, binomialSigma(PHOTONS, p), SIGMA_LIMIT);
  });

  test('two calls of 10000 give the same counts as one call of 20000', () => {
    const whole = detectPhotons(createCounts(), 0, 45 * DEG, PHOTONS, createStream(SEED, 'physics'));
    const split = createCounts();
    const stream = createStream(SEED, 'physics');
    detectPhotons(split, 0, 45 * DEG, PHOTONS / 2, stream);
    detectPhotons(split, 0, 45 * DEG, PHOTONS / 2, stream);
    assert.deepEqual(split, whole);
  });
});

describe('interferometer input errors', () => {
  test('RangeError for a non-finite angle', () => {
    assert.throws(() => detectorProbability(NaN, 0), RangeError);
    assert.throws(() => visibility(Infinity), RangeError);
  });

  test('RangeError for a negative photon count', () => {
    const stream = createStream(SEED, 'physics');
    assert.throws(() => detectPhotons(createCounts(), 0, 0, -1, stream), RangeError);
  });
});
