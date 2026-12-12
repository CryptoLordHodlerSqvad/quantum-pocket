import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { biprismFringeSpacing, biprismHit, biprismIntensity } from '../../src/engine/waves.js';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const { thresholds } = golden;

const SEED = 1;
const SPACING = 1;
const HALF_WIDTH = 5;
const BINS = 20;
const HITS = 200000;
const MIN_VISIBILITY_FIT = 0.9;

function fringes(visibility) {
  return { spacing: SPACING, halfWidth: HALF_WIDTH, visibility };
}

function hitsOf(count, visibility) {
  const stream = createStream(SEED, 'physics');
  return Array.from({ length: count }, (_, i) => biprismHit(stream, i, fringes(visibility)));
}

// Integral of biprismIntensity over the phase interval [a, b], with the period SPACING.
function integralOverPhase(a, b, visibility) {
  const linear = (b - a) / 2;
  const wave = (visibility * SPACING / (4 * Math.PI)) * (Math.sin(2 * Math.PI * b / SPACING) - Math.sin(2 * Math.PI * a / SPACING));
  return linear + wave;
}

function binProbabilities(visibility) {
  const width = SPACING / BINS;
  const period = SPACING / 2;
  return Array.from({ length: BINS }, (_, k) => integralOverPhase(k * width, (k + 1) * width, visibility) / period);
}

function phaseCounts(hits) {
  const counts = new Array(BINS).fill(0);
  for (const x of hits) {
    const phase = ((x % SPACING) + SPACING) % SPACING;
    counts[Math.min(BINS - 1, Math.floor((phase / SPACING) * BINS))] += 1;
  }
  return counts;
}

function assertBinsWithinSigma(counts, probabilities) {
  counts.forEach((count, k) => {
    const expected = HITS * probabilities[k];
    expectWithinSigma(count, expected, binomialSigma(HITS, probabilities[k]), thresholds.sigma_limit.value);
  });
}

describe('biprism fringes', () => {
  test('fringe spacing is lambda L / d; doubling the separation halves it', () => {
    const spacing = biprismFringeSpacing(5e-12, 1e-6, 1);
    assert.ok(Math.abs(spacing - 5e-6) <= 1e-12 * 5e-6, `spacing ${spacing}`);
    assert.equal(biprismFringeSpacing(5e-12, 2e-6, 1), spacing / 2);
  });

  test('intensity is 1 at a maximum, 0 at a minimum and 1/2 everywhere with no visibility', () => {
    assert.ok(Math.abs(biprismIntensity(0, SPACING, 1) - 1) <= 1e-12);
    assert.ok(Math.abs(biprismIntensity(SPACING / 2, SPACING, 1)) <= 1e-12);
    for (const x of [-0.37, 0, 0.21, 3.3]) {
      assert.equal(biprismIntensity(x, SPACING, 0), 0.5);
    }
  });

  test('same seed and index give the same hit; every hit is inside the overlap region', () => {
    const first = biprismHit(createStream(SEED, 'physics'), 7, fringes(1));
    assert.equal(first, biprismHit(createStream(SEED, 'physics'), 7, fringes(1)));
    for (const x of hitsOf(1000, 1)) {
      assert.ok(Math.abs(x) <= HALF_WIDTH, `hit ${x} outside the overlap region`);
    }
  });

  test('accumulation: the first 1000 hits of a 20000 hit run equal a 1000 hit run', () => {
    assert.deepEqual(hitsOf(20000, 1).slice(0, 1000), hitsOf(1000, 1));
  });

  test('fringes: phase bins follow the biprism intensity within sigma_limit binomial sigmas', () => {
    const counts = phaseCounts(hitsOf(HITS, 1));
    assertBinsWithinSigma(counts, binProbabilities(1));
    const max = Math.max(...counts);
    const min = Math.min(...counts);
    assert.ok((max - min) / (max + min) > MIN_VISIBILITY_FIT, `fitted visibility ${(max - min) / (max + min)}`);
  });

  test('with visibility 0 the phase bins are flat within sigma_limit binomial sigmas', () => {
    assertBinsWithinSigma(phaseCounts(hitsOf(HITS, 0)), binProbabilities(0));
  });

  test('RangeError for spacing 0, visibility 1.5, visibility -0.1, halfWidth 0, i -1', () => {
    const stream = createStream(SEED, 'physics');
    assert.throws(() => biprismHit(stream, 0, { spacing: 0, halfWidth: HALF_WIDTH, visibility: 1 }), RangeError);
    assert.throws(() => biprismHit(stream, 0, fringes(1.5)), RangeError);
    assert.throws(() => biprismHit(stream, 0, fringes(-0.1)), RangeError);
    assert.throws(() => biprismHit(stream, 0, { spacing: SPACING, halfWidth: 0, visibility: 1 }), RangeError);
    assert.throws(() => biprismHit(stream, -1, fringes(1)), RangeError);
  });
});
