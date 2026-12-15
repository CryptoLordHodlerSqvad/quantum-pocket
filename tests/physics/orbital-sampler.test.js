import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createOrbitalSampler } from '../../src/engine/orbital-sampler.js';
import { radial } from '../../src/engine/hydrogen.js';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma, ksPValue, ksStatistic } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const H = golden.hydrogen;

const SEED = 2026;
const N = 20000;
const KS_MIN_P = golden.thresholds.min_p_value.value;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;
const SIMPSON_CDF_STEP = 0.001;
const COS2_MEAN = 3 / 5;
const COS2_SIGMA = Math.sqrt(3 / 7 - (3 / 5) ** 2) / Math.sqrt(N);

const stream = createStream(SEED, 'physics');

/**
 * Draws points 0..count-1 from the sampler, each from its own event of the stream.
 * @param {ReturnType<typeof createOrbitalSampler>} sampler
 * @param {number} count
 */
function draw(sampler, count) {
  return Array.from({ length: count }, (_, i) => sampler.sample(stream.event(i)));
}

function radiiOf(points) {
  return points.map((p) => Math.hypot(p.x, p.y, p.z));
}

function cdf1s(r) {
  return 1 - Math.exp(-2 * r) * (1 + 2 * r + 2 * r * r);
}

/**
 * CDF of the radial density R_nl^2 r^2 on [0, rMax]: Simpson panels on even nodes,
 * trapezoid on odd nodes, linear interpolation between nodes.
 * @returns {(r: number) => number}
 */
function radialCdfTable(n, l, rMax) {
  const h = SIMPSON_CDF_STEP;
  const steps = Math.round(rMax / h);
  const density = (r) => radial(n, l, r) ** 2 * r * r;
  const values = Array.from({ length: steps + 1 }, (_, j) => density(j * h));
  const cum = new Float64Array(steps + 1);
  for (let j = 1; j <= steps; j += 1) {
    if (j % 2 === 0) {
      cum[j] = cum[j - 2] + (h / 3) * (values[j - 2] + 4 * values[j - 1] + values[j]);
    } else {
      cum[j] = cum[j - 1] + (h * (values[j - 1] + values[j])) / 2;
    }
  }
  const total = cum[steps];
  return (r) => {
    const x = Math.min(r / h, steps - 1e-12);
    const j = Math.floor(x);
    const f = x - j;
    return ((1 - f) * cum[j] + f * cum[j + 1]) / total;
  };
}

describe('1s radii', () => {
  const points = draw(createOrbitalSampler(1, 0, 0), N);
  const radii = radiiOf(points);

  test('KS against the analytic 1s CDF', () => {
    const d = ksStatistic(radii, cdf1s);
    assert.ok(ksPValue(d, N) > KS_MIN_P, `KS D=${d}`);
  });

  test('fraction beyond a0 matches the golden value', () => {
    const p = H.ground_probability_beyond_a0.value;
    const observed = radii.filter((r) => r > 1).length / N;
    expectWithinSigma(observed, p, binomialSigma(N, p) / N, SIGMA_LIMIT);
  });
});

describe('3s radii', () => {
  test('KS against the Simpson CDF of R_30^2 r^2', () => {
    const sampler = createOrbitalSampler(3, 0, 0);
    const radii = radiiOf(draw(sampler, N));
    const d = ksStatistic(radii, radialCdfTable(3, 0, sampler.rMax));
    assert.ok(ksPValue(d, N) > KS_MIN_P, `KS D=${d}`);
  });
});

describe('2p angular moments', () => {
  test('2p_z: mean of z^2/r^2 near 3/5, sign follows z', () => {
    const points = draw(createOrbitalSampler(2, 1, 0), N);
    const mean = points.reduce((s, p) => s + (p.z * p.z) / (p.x * p.x + p.y * p.y + p.z * p.z), 0) / N;
    expectWithinSigma(mean, COS2_MEAN, COS2_SIGMA, SIGMA_LIMIT);
    for (const p of points) {
      assert.equal(p.sign, p.z >= 0 ? 1 : -1);
    }
  });

  test('2p_x: mean of x^2/r^2 near 3/5', () => {
    const points = draw(createOrbitalSampler(2, 1, 1), N);
    const mean = points.reduce((s, p) => s + (p.x * p.x) / (p.x * p.x + p.y * p.y + p.z * p.z), 0) / N;
    expectWithinSigma(mean, COS2_MEAN, COS2_SIGMA, SIGMA_LIMIT);
  });
});

describe('reproducibility', () => {
  test('point 777 does not depend on earlier points', () => {
    const sampler = createOrbitalSampler(2, 1, 1);
    const alone = sampler.sample(stream.event(777));
    const drawn = draw(sampler, 778)[777];
    assert.deepEqual(drawn, alone);
  });
});
