import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  angleOf,
  lineOf,
  peakOf,
  points,
  shiftedLine,
} from '../../src/chapters/ch06.js';
import { runStep, stepExperiment } from '../../src/chapters/steps.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch06.json');
const stepById = (id) => chapter.steps.find((s) => s.id === id);
const anglesStep = stepById('angles');
const duaneStep = stepById('duane');
const SEEDS = [1, 2, 3, 4, 5];
const ANGLES = [45, 90, 135];

describe('chapter 6 step angle', () => {
  test('angleOf reads the prediction angle on the bench and the step angle on a step', () => {
    assert.equal(angleOf(chapter), 90);
    const scoped = { ...chapter, experiment: anglesStep.experiment };
    assert.equal(angleOf({ ...scoped, experiment: { ...scoped.experiment, angle: 135 } }), 135);
  });

  test('the bench readings at seed 7 are unchanged by the default angle', () => {
    assert.deepEqual(points(chapter, 7), points(chapter, 7, 90));
  });

  test('the measured peak moves with the angle and stays on the Compton line', () => {
    for (const seed of SEEDS) {
      for (const value of ANGLES) {
        const { points: list } = runStep(chapter, anglesStep, seed, value);
        const scoped = { ...chapter, experiment: stepExperiment(chapter, anglesStep, value) };
        const peak = peakOf(list);
        assert.ok(Math.abs(peak.x - shiftedLine(scoped, value)) <= 0.5, `seed ${seed} at ${value}`);
      }
    }
  });
});

describe('chapter 6 step judgement', () => {
  test('the angles step holds at every angle and records it in the experiment', () => {
    for (const seed of SEEDS) {
      for (const value of ANGLES) {
        const run = runStep(chapter, anglesStep, seed, value);
        assert.equal(run.holds, true, `seed ${seed} at ${value}`);
        assert.equal(run.experiment.angle, value);
      }
    }
  });

  test('Duane holds only at 90 degrees, where the tertiary line sits', () => {
    for (const seed of SEEDS) {
      assert.equal(runStep(chapter, duaneStep, seed, 90).holds, true, `seed ${seed} at 90`);
      assert.equal(runStep(chapter, duaneStep, seed, 45).holds, false, `seed ${seed} at 45`);
      assert.equal(runStep(chapter, duaneStep, seed, 135).holds, false, `seed ${seed} at 135`);
    }
  });

  test('the tertiary line stays at tertiaryAngle while Compton follows the angle', () => {
    const scoped = { ...chapter, experiment: stepExperiment(chapter, duaneStep, 135) };
    assert.equal(lineOf(scoped, 'tertiary'), shiftedLine(scoped, 90));
    assert.equal(lineOf(scoped, 'compton'), shiftedLine(scoped, 135));
  });

  test('the bench has no tertiary line', () => {
    assert.equal(lineOf(chapter, 'tertiary'), null);
  });
});
