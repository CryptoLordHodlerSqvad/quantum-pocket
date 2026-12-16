import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { curve, judge, measurements, valueOf } from '../../src/chapters/ch09.js';
import { radiusAboveCm, radiusBelowCm } from '../../src/chapters/ch09-track.js';
import { senseOf } from '../../src/chapters/ch09-steps.js';
import { runStep } from '../../src/chapters/steps.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch09.json');
const golden = await readJson('../../tests/physics/golden.json');
const stepById = (id) => chapter.steps.find((s) => s.id === id);
const downward = stepById('downward');
const plate = stepById('plate');
const SEEDS = [1, 2, 3, 4, 5];

function near(actual, expected, absolute) {
  assert.ok(
    Math.abs(actual - expected) <= absolute,
    `${actual} is not within ${absolute} of ${expected}`,
  );
}

describe('chapter 9 reading step', () => {
  test('both readings fit the photograph for every seed', () => {
    for (const seed of SEEDS) {
      for (const reading of [1, 2]) {
        const run = runStep(chapter, downward, seed, reading);
        assert.equal(run.holds, true);
        assert.equal(run.experiment.reading, reading);
        assert.ok(run.curve.length > 0);
      }
    }
  });

  test('the two readings draw the same curve', () => {
    const one = runStep(chapter, downward, 1, 1).curve;
    const two = runStep(chapter, downward, 1, 2).curve;
    assert.deepEqual(one, two);
  });

  test('a reading outside 1 and 2 has no sense', () => {
    assert.throws(() => senseOf(3), RangeError);
  });
});

describe('chapter 9 lead plate step', () => {
  test('the curve is not the same on both sides for every seed', () => {
    for (const seed of SEEDS) {
      assert.equal(runStep(chapter, plate, seed).holds, false);
    }
  });

  test('the lead takes energy: 14 cm above, about 3.76 cm below', () => {
    const experiment = { ...chapter, experiment: plate.experiment };
    near(radiusAboveCm(experiment), 210000 / 15000, 1e-9);
    near(golden.lead_loss.electron_exit.cases[0].value, 16.92197, 1e-5);
    near(radiusBelowCm(experiment), 3.7613, 1e-3);
    assert.ok(radiusBelowCm(experiment) < radiusAboveCm(experiment));
  });
});

describe('chapter 9 bench unchanged', () => {
  test('the photograph still gives 14 cm below and 5 cm above', () => {
    const measured = measurements(chapter);
    near(valueOf(measured, 'below'), 14, 1e-9);
    near(valueOf(measured, 'above'), 5, 1e-9);
    assert.equal(judge(chapter, measured, 'positive').holds, true);
    assert.ok(curve(chapter, 'radius', [0, 1], 'positive').length > 0);
  });
});
