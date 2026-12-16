import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runStep } from '../../src/chapters/steps.js';
import { kind } from '../../src/chapters/ch11.js';
import {
  alphaError,
  gateJudge,
  gatePoints,
  isGates,
} from '../../src/chapters/ch11-gates.js';
import { isPlate, platePoints, plateJudge } from '../../src/chapters/ch11-plate.js';

const chapter = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../data/chapters/ch11.json', import.meta.url)), 'utf8'),
);
const step = (id) => chapter.steps.find((s) => s.id === id);
const scopeOf = (id) => ({ ...chapter, experiment: step(id).experiment });
const TOLERANCE = 1e-9;
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('chapter 11 plate step (taylor)', () => {
  test('holds on seeds 1 to 300', () => {
    for (const seed of range(1, 300)) {
      assert.equal(runStep(chapter, step('taylor'), seed).holds, true, `seed ${seed}`);
    }
  });

  test('seed 1 has 24 points summing to 1920 and a curve peak of 2 x 1920 / 24', () => {
    const run = runStep(chapter, step('taylor'), 1);
    assert.equal(run.points.length, 24);
    assert.equal(run.points.reduce((sum, p) => sum + p.y, 0), 1920);
    const peak = Math.max(...run.curve.map((p) => p.y));
    assert.ok(Math.abs(peak - (2 * 1920) / 24) < TOLERANCE);
  });
});

describe('chapter 11 gates steps (hbt and orsay)', () => {
  test('hbt does not hold on seeds 1 to 100, with alpha between 1.4 and 2.5', () => {
    for (const seed of range(1, 100)) {
      const run = runStep(chapter, step('hbt'), seed);
      assert.equal(run.holds, false, `seed ${seed}`);
      assert.ok(run.worst.alpha > 1.4 && run.worst.alpha < 2.5, `seed ${seed}`);
    }
  });

  test('hbt curve is 1 everywhere and seed 1 has 10 points, the last at x 40', () => {
    const run = runStep(chapter, step('hbt'), 1);
    assert.ok(run.curve.every((p) => p.y === 1));
    assert.equal(run.points.length, 10);
    assert.equal(run.points.at(-1).x, 40);
  });

  test('orsay does not hold on seeds 1 to 100, with alpha below 0.5', () => {
    for (const seed of range(1, 100)) {
      const run = runStep(chapter, step('orsay'), seed);
      assert.equal(run.holds, false, `seed ${seed}`);
      assert.ok(run.worst.alpha < 0.5, `seed ${seed}`);
    }
  });
});

describe('chapter 11 fringes step', () => {
  test('holds on seeds 1 to 100 and seed 1 has 24 points', () => {
    for (const seed of range(1, 100)) {
      assert.equal(runStep(chapter, step('fringes'), seed).holds, true, `seed ${seed}`);
    }
    assert.equal(runStep(chapter, step('fringes'), 1).points.length, 24);
  });
});

describe('chapter 11 step judges with a foreign law', () => {
  test('plate judge does not hold for chance, gate judge does not hold for sharp', () => {
    const plate = scopeOf('taylor');
    assert.equal(plateJudge(plate, platePoints(plate, 1), 'chance').holds, false);
    const gates = scopeOf('hbt');
    assert.equal(gateJudge(gates, gatePoints(gates, 1), 'sharp').holds, false);
  });

  test('gate judge with no points does not hold', () => {
    assert.equal(gateJudge(scopeOf('hbt'), [], 'chance').holds, false);
  });
});

describe('chapter 11 own experiment', () => {
  test('the bench is neither plate, gates nor fringes and keeps 48 points', () => {
    assert.equal(isPlate(chapter.experiment), false);
    assert.equal(isGates(chapter.experiment), false);
    assert.equal(chapter.experiment.fringes, undefined);
    assert.equal(kind.points(chapter, 1).length, 48);
  });
});

describe('chapter 11 gate alpha error', () => {
  test('with 4 coincidences alpha is 4 and its error is alpha over 2', () => {
    assert.equal(alphaError({ gates: 100, transmitted: 10, reflected: 10, coincidences: 4 }), 2);
  });

  test('with no coincidences the error is one coincidence worth: 1', () => {
    assert.equal(alphaError({ gates: 100, transmitted: 10, reflected: 10, coincidences: 0 }), 1);
  });
});
