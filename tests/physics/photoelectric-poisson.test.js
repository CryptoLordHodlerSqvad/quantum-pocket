import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { emissionTimes } from '../../src/engine/photoelectric.js';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma, ksPValue, ksStatistic } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;
const MIN_P = golden.thresholds.min_p_value.value;
const FIRST = golden.photoelectric.first_emission_probability.cases[0];

const RATE = 2000;
const SEED = 1;
const FIRST_SEEDS = 4000;

function gapsOf(times) {
  return times.map((t, i) => (i === 0 ? t : t - times[i - 1]));
}

describe('photoelectric Poisson emission times', () => {
  test('rate 0 gives no instants', () => {
    assert.deepEqual(emissionTimes(createStream(SEED, 'physics'), 0, 1), []);
  });

  test('same seed gives the same instants; times are increasing and inside [0, duration)', () => {
    const first = emissionTimes(createStream(SEED, 'physics'), RATE, 1);
    const again = emissionTimes(createStream(SEED, 'physics'), RATE, 1);
    assert.deepEqual(first, again);
    for (let i = 0; i < first.length; i += 1) {
      assert.ok(first[i] >= 0 && first[i] < 1);
      if (i > 0) assert.ok(first[i] >= first[i - 1]);
    }
  });

  test('2000/s over 1 s: count within sigma of the mean, gaps exponential', () => {
    const times = emissionTimes(createStream(SEED, 'physics'), RATE, 1);
    expectWithinSigma(times.length, RATE, Math.sqrt(RATE), SIGMA_LIMIT);
    const gaps = gapsOf(times);
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    expectWithinSigma(mean, 1 / RATE, (1 / RATE) / Math.sqrt(gaps.length), SIGMA_LIMIT);
    const cdf = (x) => 1 - Math.exp(-RATE * x);
    assert.ok(ksPValue(ksStatistic(gaps, cdf), gaps.length) > MIN_P);
  });

  test('first electron: fraction of seeds with an instant matches the golden probability', () => {
    let hits = 0;
    for (let seed = 1; seed <= FIRST_SEEDS; seed += 1) {
      const times = emissionTimes(createStream(seed, 'physics'), FIRST.rate, FIRST.window);
      hits += times.length > 0 ? 1 : 0;
    }
    expectWithinSigma(hits / FIRST_SEEDS, FIRST.value, binomialSigma(FIRST_SEEDS, FIRST.value) / FIRST_SEEDS, SIGMA_LIMIT);
  });

  test('RangeError for negative rate, NaN duration, and too many expected events', () => {
    const stream = createStream(SEED, 'physics');
    assert.throws(() => emissionTimes(stream, -1, 1), RangeError);
    assert.throws(() => emissionTimes(stream, 1, NaN), RangeError);
    assert.throws(() => emissionTimes(stream, 1e6, 1), RangeError);
  });
});
