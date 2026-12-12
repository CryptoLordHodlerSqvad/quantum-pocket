import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  angularSpread,
  deBroglieWavelength,
  gaussianSlitHit,
  momentumSpread,
  slitFirstMinimum,
} from '../../src/engine/waves.js';
import { createStream } from '../../src/engine/rng.js';
import { ksPValue, ksStatistic } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const { waves, thresholds } = golden;

const DEG = Math.PI / 180;
const NM = 1e-9;
const SEED = 1;
const SAMPLES = 100000;
const SCREEN_DISTANCE = 0.1;
const SIGMA_X = 1 * NM;
const SPREAD_TOLERANCE = 0.01;
const AS_P = 0.3275911;
const AS_A = [0.254829592, -0.284496736, 1.421413741, -1.453152027, 1.061405429];

const wavelength = deBroglieWavelength(54);
const sigmaTheta = angularSpread(wavelength, SIGMA_X);

function erf(x) {
  const sign = x < 0 ? -1 : 1;
  const t = 1 / (1 + AS_P * Math.abs(x));
  const poly = AS_A.reduceRight((acc, a) => (acc + a) * t, 0);
  return sign * (1 - poly * Math.exp(-x * x));
}

function normalCdf(z) {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

function assertRelative(actual, expected, relative) {
  assert.ok(
    Math.abs(actual - expected) <= relative * Math.abs(expected),
    `actual ${actual}, expected ${expected}, relative tolerance ${relative}`,
  );
}

describe('Gaussian and sharp slit spreads', () => {
  test('angularSpread at 54 V matches the golden values for 0.2, 1 and 5 nm', () => {
    const { tolerance, cases } = waves.angular_spread_54V;
    for (const c of cases) {
      assertRelative(angularSpread(wavelength, c.sigmaNm * NM) / DEG, c.value, tolerance.relative);
    }
  });

  test('sigma_x times sigma_p equals hbar / 2 at 0.2, 1 and 5 nm', () => {
    const { tolerance, value } = waves.uncertainty_product;
    for (const sigmaNm of [0.2, 1, 5]) {
      const sigmaX = sigmaNm * NM;
      assertRelative(sigmaX * momentumSpread(sigmaX), value, tolerance.relative);
    }
  });

  test('halving sigma_x doubles the spread; 54 to 216 V halves it', () => {
    assertRelative(angularSpread(wavelength, SIGMA_X / 2), 2 * sigmaTheta, 1e-12);
    const quadrupled = deBroglieWavelength(216);
    assertRelative(angularSpread(quadrupled, SIGMA_X), sigmaTheta / 2, 1e-12);
  });

  test('sharp slit first minimum at 1 nm matches the golden value; at 0.1 nm there is none', () => {
    const { tolerance, value } = waves.slit_first_minimum_1nm;
    assertRelative(slitFirstMinimum(wavelength, 1 * NM) / DEG, value, tolerance.relative);
    assert.equal(slitFirstMinimum(wavelength, 0.1 * NM), null);
  });

  test('same seed and index give the same hit', () => {
    const options = { sigmaTheta, screenDistance: SCREEN_DISTANCE };
    const first = gaussianSlitHit(createStream(SEED, 'physics'), 5, options);
    const again = gaussianSlitHit(createStream(SEED, 'physics'), 5, options);
    assert.equal(first, again);
  });

  test('hits give atan(x / L) normally distributed with sigma_theta (KS and spread)', () => {
    const stream = createStream(SEED, 'physics');
    const options = { sigmaTheta, screenDistance: SCREEN_DISTANCE };
    const angles = [];
    for (let i = 0; i < SAMPLES; i += 1) {
      const x = gaussianSlitHit(stream, i, options);
      assert.notEqual(x, null);
      angles.push(Math.atan(x / SCREEN_DISTANCE));
    }
    const standardized = angles.map((a) => a / sigmaTheta);
    const d = ksStatistic(standardized, normalCdf);
    assert.ok(ksPValue(d, SAMPLES) > thresholds.min_p_value.value, `KS D ${d}`);
    const mean = angles.reduce((sum, a) => sum + a, 0) / SAMPLES;
    const variance = angles.reduce((sum, a) => sum + (a - mean) ** 2, 0) / (SAMPLES - 1);
    assertRelative(Math.sqrt(variance), sigmaTheta, SPREAD_TOLERANCE);
  });

  test('RangeError for sigmaX 0, wavelength -1, width 0, screenDistance 0, i -1', () => {
    const stream = createStream(SEED, 'physics');
    const options = { sigmaTheta, screenDistance: SCREEN_DISTANCE };
    assert.throws(() => angularSpread(wavelength, 0), RangeError);
    assert.throws(() => angularSpread(-1, SIGMA_X), RangeError);
    assert.throws(() => slitFirstMinimum(wavelength, 0), RangeError);
    assert.throws(() => gaussianSlitHit(stream, 0, { sigmaTheta, screenDistance: 0 }), RangeError);
    assert.throws(() => gaussianSlitHit(stream, -1, options), RangeError);
  });
});
