import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  collisionDiameter,
  rutherfordScale,
  scatteringsBeyond,
} from '../../src/engine/scattering.js';
import { createStream } from '../../src/engine/rng.js';
import { expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH03_PATH = fileURLToPath(new URL('../../data/chapters/ch03.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch03 = JSON.parse(await readFile(CH03_PATH, 'utf8'));
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;

const DEG = Math.PI / 180;
const RUNS = 400;
const SEED = 1;

const { experiment: E } = ch03;
const SCALE = rutherfordScale({
  atomsPerCm3: E.atomsPerCm3,
  thickness: E.thickness,
  collisionDiameter: collisionDiameter(E.alphaCharge, E.nuclearCharge, E.energyMeV),
});
const MIN_ANGLE = Math.min(...E.angles) * DEG;
const COUNT = E.alphas;

const RUNS_HITS = Array.from({ length: RUNS }, (_, k) =>
  scatteringsBeyond(createStream(SEED + k, 'physics'), COUNT, MIN_ANGLE, SCALE),
);

describe('scatteringsBeyond', () => {
  test('same seed gives the same hits, indices increasing in [0, count), angles in [minAngle, PI]', () => {
    const first = scatteringsBeyond(createStream(SEED, 'physics'), COUNT, MIN_ANGLE, SCALE);
    const again = scatteringsBeyond(createStream(SEED, 'physics'), COUNT, MIN_ANGLE, SCALE);
    assert.deepEqual(first, again);
    let previous = -1;
    for (const { index, angle } of first) {
      assert.ok(Number.isInteger(index) && index > previous && index < COUNT);
      assert.ok(angle >= MIN_ANGLE && angle <= Math.PI);
      previous = index;
    }
  });

  test('the count beyond 90 degrees is Poisson around the golden fraction', () => {
    const mu = COUNT * golden.scattering.fraction_beyond_90.value;
    const sigma = Math.sqrt(mu / RUNS);
    const mean = RUNS_HITS.reduce((sum, hits) => sum + hits.filter((h) => h.angle > Math.PI / 2).length, 0) / RUNS;
    expectWithinSigma(mean, mu, sigma, SIGMA_LIMIT);
  });

  test('the count beyond the smallest angle follows the cot^2 law', () => {
    const nu = (COUNT * golden.scattering.fraction_beyond_90.value) / Math.tan(MIN_ANGLE / 2) ** 2;
    const sigma = Math.sqrt(nu / RUNS);
    const mean = RUNS_HITS.reduce((sum, hits) => sum + hits.length, 0) / RUNS;
    expectWithinSigma(mean, nu, sigma, SIGMA_LIMIT);
  });

  test('count 0 gives an empty array', () => {
    assert.deepEqual(scatteringsBeyond(createStream(SEED, 'physics'), 0, MIN_ANGLE, SCALE), []);
  });

  test('RangeError for count -1, 1.5 and 10000001, for minAngle 0 and for minAngle 0.1 degree', () => {
    const stream = createStream(SEED, 'physics');
    assert.throws(() => scatteringsBeyond(stream, -1, MIN_ANGLE, SCALE), RangeError);
    assert.throws(() => scatteringsBeyond(stream, 1.5, MIN_ANGLE, SCALE), RangeError);
    assert.throws(() => scatteringsBeyond(stream, 10000001, MIN_ANGLE, SCALE), RangeError);
    assert.throws(() => scatteringsBeyond(stream, COUNT, 0, SCALE), RangeError);
    assert.throws(() => scatteringsBeyond(stream, COUNT, 0.1 * DEG, SCALE), RangeError);
  });
});
