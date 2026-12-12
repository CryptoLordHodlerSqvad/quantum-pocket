import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  SINGLE_PHOTON,
  alphaEstimate,
  createGateCounts,
  gateProbabilities,
  measureGates,
  poissonPhotonNumber,
} from '../../src/engine/anticorrelation.js';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH11_PATH = fileURLToPath(new URL('../../data/chapters/ch11.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch11 = JSON.parse(await readFile(CH11_PATH, 'utf8'));
const G = golden.interferometer;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;

const TOLERANCE = 1e-12;
const GATES = 20000;
const N_MAX = 40;

describe('single photon and Poisson light', () => {
  test('one photon per gate: alpha is 0 and no coincidence at every efficiency', () => {
    for (const eta of [0.1, 0.5, 1]) {
      const { alpha, coincidence } = gateProbabilities(SINGLE_PHOTON, eta);
      assert.ok(Math.abs(alpha - G.single_photon_alpha.value) <= G.single_photon_alpha.tolerance.absolute);
      assert.ok(Math.abs(coincidence) <= TOLERANCE);
    }
  });

  test('Poisson light gives alpha = 1 and never less than the classical bound', () => {
    for (const mean of [0.2, 1, 3]) {
      for (const eta of [0.5, 1]) {
        const { alpha } = gateProbabilities(poissonPhotonNumber(mean, N_MAX), eta);
        assert.ok(Math.abs(alpha - G.poisson_alpha.value) <= G.poisson_alpha.tolerance.absolute);
        assert.ok(alpha >= G.classical_alpha_bound.value - TOLERANCE);
      }
    }
  });

  test('two photons in one gate at efficiency 1: coincidence 0.5, transmitted 0.75, alpha 0.5 / 0.5625', () => {
    const g = gateProbabilities([0, 0, 1], 1);
    assert.ok(Math.abs(g.coincidence - 0.5) <= TOLERANCE);
    assert.ok(Math.abs(g.transmitted - 0.75) <= TOLERANCE);
    assert.ok(Math.abs(g.alpha - 0.5 / 0.5625) <= TOLERANCE);
  });

  test('20000 single-photon gates: no coincidence, every gate clicks one side, T near half', () => {
    const counts = measureGates(createGateCounts(), SINGLE_PHOTON, 1, GATES, createStream(13, 'physics'));
    assert.equal(counts.coincidences, 0);
    assert.equal(counts.transmitted + counts.reflected, GATES);
    expectWithinSigma(counts.transmitted, GATES / 2, binomialSigma(GATES, 0.5), SIGMA_LIMIT);
    assert.equal(alphaEstimate(counts), 0);
  });

  test('20000 Poisson gates: each tally matches its exact probability', () => {
    const photons = poissonPhotonNumber(0.2, N_MAX);
    const exact = gateProbabilities(photons, 1);
    const counts = measureGates(createGateCounts(), photons, 1, GATES, createStream(17, 'physics'));
    expectWithinSigma(counts.transmitted, GATES * exact.transmitted, binomialSigma(GATES, exact.transmitted), SIGMA_LIMIT);
    expectWithinSigma(counts.reflected, GATES * exact.reflected, binomialSigma(GATES, exact.reflected), SIGMA_LIMIT);
    expectWithinSigma(counts.coincidences, GATES * exact.coincidence, binomialSigma(GATES, exact.coincidence), SIGMA_LIMIT);
  });
});

describe('chapter 11 anticorrelation', () => {
  test('the GRA measured alpha lies between the single-photon value and the classical bound', () => {
    const { alpha } = ch11.experiment.gra;
    assert.ok(alpha > G.single_photon_alpha.value);
    assert.ok(alpha < G.classical_alpha_bound.value);
  });
});

describe('anticorrelation input errors', () => {
  test('alphaEstimate is null before any click on T or R', () => {
    assert.equal(alphaEstimate(createGateCounts()), null);
  });

  test('RangeError for a mean that is not positive, an efficiency out of range, a negative probability and a fractional count', () => {
    const stream = createStream(13, 'physics');
    assert.throws(() => poissonPhotonNumber(0, 10), RangeError);
    assert.throws(() => gateProbabilities([0, 1], 0), RangeError);
    assert.throws(() => gateProbabilities([0, -1], 1), RangeError);
    assert.throws(() => measureGates(createGateCounts(), SINGLE_PHOTON, 1, 1.5, stream), RangeError);
  });
});
