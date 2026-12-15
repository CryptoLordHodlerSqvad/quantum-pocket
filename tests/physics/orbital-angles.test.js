import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createOrbitalSampler } from '../../src/engine/orbital-sampler.js';
import { harmonicBound, realHarmonic } from '../../src/engine/harmonics.js';
import { createStream } from '../../src/engine/rng.js';
import { ksPValue, ksStatistic } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));

const SEED = 2027;
const N = 20000;
const KS_MIN_P = golden.thresholds.min_p_value.value;
const TWO_PI = 2 * Math.PI;

const stream = createStream(SEED, 'physics');

/**
 * CDF of cos(theta) for |Y_20|^2, the density of 3d_z^2, on [-1, 1].
 * @param {number} c
 */
function cosThetaCdf(c) {
  return (5 / 8) * ((9 / 5) * (c ** 5 + 1) - 2 * (c ** 3 + 1) + (c + 1));
}

/**
 * CDF of phi for sin^2(2 phi), the angular density of 3d_xy, on [0, 2 pi].
 * @param {number} phi
 */
function phiCdf(phi) {
  return phi / TWO_PI - Math.sin(4 * phi) / (8 * Math.PI);
}

function cosThetaOf(p) {
  return p.z / Math.hypot(p.x, p.y, p.z);
}

function phiOf(p) {
  const angle = Math.atan2(p.y, p.x);
  return angle < 0 ? angle + TWO_PI : angle;
}

function drawPoints(sampler) {
  return Array.from({ length: N }, (_, i) => sampler.sample(stream.event(i)));
}

function pValueOf(samples, cdf) {
  return ksPValue(ksStatistic(samples, cdf), N);
}

function drawBiasedCosTheta(event, l, m) {
  const bound = Math.sqrt(harmonicBound(l));
  for (;;) {
    const cosTheta = 2 * event.next() - 1;
    const phi = TWO_PI * event.next();
    const threshold = event.next() * bound;
    if (threshold < Math.abs(realHarmonic(l, m, cosTheta, phi))) return cosTheta;
  }
}

function drawBiasedCosThetas(l, m) {
  return Array.from({ length: N }, (_, i) => {
    const event = stream.event(i);
    event.next();
    return drawBiasedCosTheta(event, l, m);
  });
}

describe('3d_z^2 cos(theta) distribution', () => {
  const points = drawPoints(createOrbitalSampler(3, 2, 0));

  test('KS of cos(theta) against the analytic CDF', () => {
    const p = pValueOf(points.map(cosThetaOf), cosThetaCdf);
    assert.ok(p > KS_MIN_P, `KS p=${p}`);
  });

  test('negative control: |Y| density is rejected by the same KS test', () => {
    const p = pValueOf(drawBiasedCosThetas(2, 0), cosThetaCdf);
    assert.ok(p < KS_MIN_P, `control KS p=${p} should fall below ${KS_MIN_P}`);
  });
});

describe('3d_xy phi distribution', () => {
  test('KS of phi against the analytic CDF', () => {
    const points = drawPoints(createOrbitalSampler(3, 2, -2));
    const p = pValueOf(points.map(phiOf), phiCdf);
    assert.ok(p > KS_MIN_P, `KS p=${p}`);
  });
});
