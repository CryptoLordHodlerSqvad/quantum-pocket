import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { gaussian, judge, lawCurve, measurePoints, ratio } from '../../src/chapters/ch01.js';
import { createStream } from '../../src/engine/rng.js';
import { expectWithinSigma } from '../helpers/stats.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch01.json');
const golden = await readJson('../physics/golden.json');
const exp = chapter.experiment;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;
const REFERENCE_K = 1273.15;
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);
const STATISTICS_DRAWS = 2000;

describe('chapter 1 measured points', () => {
  test('same seed gives the same points, another seed another value', () => {
    assert.deepEqual(measurePoints(exp, 7), measurePoints(exp, 7));
    assert.notEqual(measurePoints(exp, 7)[0].value, measurePoints(exp, 8)[0].value);
  });

  test('one point per temperature', () => {
    assert.equal(measurePoints(exp, 7).length, exp.temperatures.length);
  });

  test('the reference point is within 4 sigma of 1', () => {
    const point = measurePoints(exp, 7).find((p) => p.temperature === REFERENCE_K);
    expectWithinSigma(point.value, 1, point.sigma, SIGMA_LIMIT);
  });
});

describe('judging the laws', () => {
  for (const seed of SEEDS) {
    test(`Planck holds for seed ${seed}`, () => {
      assert.equal(judge(measurePoints(exp, seed), 'planck', exp).holds, true);
    });

    test(`Wien fails on the hottest point for seed ${seed}`, () => {
      const hottest = Math.max(...exp.temperatures);
      const { holds, worst } = judge(measurePoints(exp, seed), 'wien', exp);
      assert.equal(holds, false);
      assert.equal(worst.temperature, hottest);
      assert.ok(worst.sigmas > 10, `sigmas ${worst.sigmas}`);
    });
  }
});

describe('law curves', () => {
  test('Wien at the reference temperature is 1', () => {
    assert.ok(Math.abs(lawCurve('wien', exp, [REFERENCE_K])[0].value - 1) <= 1e-12);
  });

  test('unknown law name throws RangeError', () => {
    assert.throws(() => ratio('nope', exp, 1000), RangeError);
  });
});

describe('gaussian noise', () => {
  test('mean and standard deviation of standard normal draws', () => {
    const draws = Array.from({ length: STATISTICS_DRAWS }, (_, i) =>
      gaussian(createStream(3, 'physics').event(i)),
    );
    const mean = draws.reduce((a, b) => a + b, 0) / STATISTICS_DRAWS;
    const variance =
      draws.reduce((a, b) => a + (b - mean) ** 2, 0) / (STATISTICS_DRAWS - 1);
    assert.ok(Math.abs(mean) <= 4 / Math.sqrt(STATISTICS_DRAWS), `mean ${mean}`);
    assert.ok(Math.abs(Math.sqrt(variance) - 1) <= 0.05, `sd ${Math.sqrt(variance)}`);
  });
});
