import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  alphaEstimate,
  createGateCounts,
  gateProbabilities,
  heraldedPhotonNumber,
  measureGates,
  poissonPhotonNumber,
  thermalPhotonNumber,
} from '../../src/engine/anticorrelation.js';
import { createStream } from '../../src/engine/rng.js';
import { expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.interferometer;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;

const N_THERMAL = 60;
const N_HERALDED = 40;
const N_MAX = 40;
const SEEDS = [1, 2, 3, 4, 5];
const GATES = 40000;

function withinRelative(actual, expected, relative) {
  assert.ok(Math.abs(actual - expected) <= relative * Math.abs(expected), `${actual} vs ${expected}`);
}

function sum(values) {
  return values.reduce((a, b) => a + b, 0);
}

describe('thermal and heralded light against golden alpha', () => {
  test('thermal light matches every golden case', () => {
    for (const c of G.thermal_alpha.cases) {
      const { alpha } = gateProbabilities(thermalPhotonNumber(c.mean, N_THERMAL), c.efficiency);
      withinRelative(alpha, c.value, G.thermal_alpha.tolerance.relative);
    }
  });

  test('heralded light matches every golden case', () => {
    for (const c of G.heralded_alpha.cases) {
      const { alpha } = gateProbabilities(heraldedPhotonNumber(c.herald, c.mean, N_HERALDED), c.efficiency);
      withinRelative(alpha, c.value, G.heralded_alpha.tolerance.relative);
    }
  });

  test('heralded light at small efficiency reaches the Grangier-Roger-Aspect limit eq. 8', () => {
    const { alpha } = gateProbabilities(heraldedPhotonNumber(1, 0.1214, N_HERALDED), 0.001);
    withinRelative(alpha, G.heralded_alpha_limit.value, G.heralded_alpha_limit.tolerance.relative);
  });
});

describe('thermal and heralded distributions', () => {
  test('herald 0 is the Poisson distribution, element by element', () => {
    const heralded = heraldedPhotonNumber(0, 0.3, 20);
    const poisson = poissonPhotonNumber(0.3, 20);
    assert.equal(heralded.length, poisson.length);
    heralded.forEach((p, n) => assert.ok(Math.abs(p - poisson[n]) <= 1e-15));
  });

  test('herald 1 has no vacuum term', () => {
    assert.equal(heraldedPhotonNumber(1, 0.7, 20)[0], 0);
  });

  test('thermal and heralded distributions sum to 1', () => {
    assert.ok(Math.abs(sum(thermalPhotonNumber(0.2, N_MAX)) - 1) <= 1e-12);
    assert.ok(Math.abs(sum(heraldedPhotonNumber(0.5, 0.2, N_MAX)) - 1) <= 1e-12);
  });

  test('alpha grows with the mean for herald 1 at efficiency 0.1 and stays below 1', () => {
    const alphas = [0.05, 0.1214, 0.5, 1, 3].map(
      (mean) => gateProbabilities(heraldedPhotonNumber(1, mean, N_HERALDED), 0.1).alpha,
    );
    for (let i = 1; i < alphas.length; i += 1) assert.ok(alphas[i] > alphas[i - 1]);
    assert.ok(alphas.every((a) => a < 1));
  });
});

describe('thermal light gates', () => {
  test('measured alpha over 40000 gates matches the exact alpha within 5 sigma for seeds 1 to 5', () => {
    const photons = thermalPhotonNumber(0.2, N_MAX);
    const exact = gateProbabilities(photons, 0.5).alpha;
    for (const seed of SEEDS) {
      const counts = measureGates(createGateCounts(), photons, 0.5, GATES, createStream(seed, 'physics'));
      const sigma = exact / Math.sqrt(counts.coincidences);
      expectWithinSigma(alphaEstimate(counts), exact, sigma, 5);
    }
  });
});

describe('thermal and heralded input errors', () => {
  test('thermal light: RangeError for a mean that is zero or NaN, and for nMax 0', () => {
    assert.throws(() => thermalPhotonNumber(0, 10), RangeError);
    assert.throws(() => thermalPhotonNumber(NaN, 10), RangeError);
    assert.throws(() => thermalPhotonNumber(0.2, 0), RangeError);
  });

  test('heralded light: RangeError for a herald outside [0, 1] or NaN, and for a mean of 0', () => {
    assert.throws(() => heraldedPhotonNumber(-0.1, 0.2, 10), RangeError);
    assert.throws(() => heraldedPhotonNumber(1.1, 0.2, 10), RangeError);
    assert.throws(() => heraldedPhotonNumber(NaN, 0.2, 10), RangeError);
    assert.throws(() => heraldedPhotonNumber(0.5, 0, 10), RangeError);
  });
});
