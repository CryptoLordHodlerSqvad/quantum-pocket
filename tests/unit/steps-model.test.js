import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  betOutcome,
  displayValue,
  overlayRuns,
  runStep,
  stepExperiment,
} from '../../src/chapters/steps.js';

const chapter = JSON.parse(
  readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'),
);
const SEEDS = [1, 2, 3, 7, 42];
const stepById = (id) => chapter.steps.find((s) => s.id === id);
const CHOSEN = { lummerPringsheim: 0.0000123 };

test('paschen holds under Wien and not under Rayleigh-Jeans', () => {
  for (const seed of SEEDS) {
    const paschen = stepById('paschen');
    assert.equal(runStep(chapter, paschen, seed).holds, true, `seed ${seed}`);
    assert.equal(runStep(chapter, paschen, seed, null, 'rayleighJeans').holds, false, `seed ${seed}`);
  }
});

test('lummerPringsheim holds only at the first wavelength', () => {
  const step = stepById('lummerPringsheim');
  const [first, second, third] = step.vary.values;
  for (const seed of SEEDS) {
    assert.equal(runStep(chapter, step, seed, first).holds, true, `seed ${seed}`);
    assert.equal(runStep(chapter, step, seed, second).holds, false, `seed ${seed}`);
    assert.equal(runStep(chapter, step, seed, third).holds, false, `seed ${seed}`);
  }
});

test('rubensKurlbaum fails Wien, holds Rayleigh-Jeans and Planck', () => {
  const step = stepById('rubensKurlbaum');
  for (const seed of SEEDS) {
    assert.equal(stepExperiment(chapter, step), chapter.experiment);
    assert.equal(runStep(chapter, step, seed, null, 'wien').holds, false, `seed ${seed}`);
    assert.equal(runStep(chapter, step, seed, null, 'rayleighJeans').holds, true, `seed ${seed}`);
    assert.equal(runStep(chapter, step, seed, null, 'planck').holds, true, `seed ${seed}`);
  }
});

test('rayleigh overlay holds for rubensKurlbaum and not for paschen', () => {
  for (const seed of SEEDS) {
    const runs = overlayRuns(chapter, stepById('rayleigh'), seed, CHOSEN);
    assert.deepEqual(runs.map((r) => r.id), ['rubensKurlbaum', 'paschen']);
    assert.deepEqual(runs.map((r) => r.holds), [true, false], `seed ${seed}`);
  }
});

test('planck overlay holds for all three earlier runs', () => {
  for (const seed of SEEDS) {
    const runs = overlayRuns(chapter, stepById('planck'), seed, CHOSEN);
    assert.equal(runs.length, 3);
    assert.deepEqual(runs.map((r) => r.holds), [true, true, true], `seed ${seed}`);
  }
});

test('yMax is a multiple of 0.5 and clears every point', () => {
  for (const seed of SEEDS) {
    const { points, yMax } = runStep(chapter, stepById('paschen'), seed);
    assert.equal(Number.isInteger(yMax * 2), true, `seed ${seed}`);
    for (const p of points) {
      assert.ok(yMax >= 1.15 * p.y, `seed ${seed}`);
    }
  }
});

test('displayValue converts the lummerPringsheim wavelength to micrometres', () => {
  assert.equal(displayValue(stepById('lummerPringsheim'), 0.0000123), 12.3);
});

test('betOutcome grades bets against the verdict', () => {
  assert.equal(betOutcome('yes', true), 'right');
  assert.equal(betOutcome('yes', false), 'wrong');
  assert.equal(betOutcome('no', false), 'right');
  assert.equal(betOutcome('no', true), 'wrong');
  assert.equal(betOutcome('unknown', true), 'watched');
  assert.equal(betOutcome('unknown', false), 'watched');
});

test('stepExperiment refuses an overlay step', () => {
  assert.throws(() => stepExperiment(chapter, stepById('planck')), RangeError);
});
