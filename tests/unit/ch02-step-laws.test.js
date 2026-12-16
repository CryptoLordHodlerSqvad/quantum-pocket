import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { kind, thresholdTHz, energyAt } from '../../src/chapters/ch02.js';
import { lawAt, sqrtFit } from '../../src/chapters/ch02-laws.js';
import { runStep } from '../../src/chapters/steps.js';
import { maxKineticEnergy } from '../../src/engine/photoelectric.js';
import { SPEED_OF_LIGHT } from '../../src/engine/constants.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch02.json');
const SEED = 7;
const stepOf = (id) => chapter.steps.find((s) => s.id === id);

describe('ch02 square-root fit', () => {
  test('sqrt(y) = 2x + 1 is recovered exactly', () => {
    const points = [1, 2, 3].map((x) => ({ x, y: (2 * x + 1) ** 2, emitted: true }));
    const { a, b } = sqrtFit(points);
    assert.ok(Math.abs(a - 2) <= 1e-9);
    assert.ok(Math.abs(b - 1) <= 1e-9);
  });

  test('one emitted point is not enough', () => {
    assert.throws(() => sqrtFit([{ x: 1, y: 1, emitted: true }]), RangeError);
  });
});

describe('ch02 Lenard step, classical law', () => {
  const step = stepOf('lenard');
  const run = runStep(chapter, step, SEED);
  const expected = maxKineticEnergy(SPEED_OF_LIGHT / 2.5e-7, 4.3);

  test('the three lights give the same energy and the law fails', () => {
    assert.equal(run.holds, false);
    assert.deepEqual(
      run.points.map((p) => p.x),
      [1, 10, 70],
    );
    for (const p of run.points) {
      assert.ok(Math.abs(p.y - expected) <= 1e-12);
      assert.equal(p.sigma, 0.02);
    }
  });
});

describe('ch02 Ladenburg and Millikan steps', () => {
  test('the Ladenburg step holds under its law and under Einstein', () => {
    const step = stepOf('ladenburg');
    assert.equal(runStep(chapter, step, SEED).holds, true);
    assert.equal(runStep(chapter, step, SEED, null, 'einstein').holds, true);
  });

  test('the Millikan step fails Ladenburg and holds under Einstein, inside its domain', () => {
    const step = stepOf('millikan');
    const run = runStep(chapter, step, SEED);
    assert.equal(run.holds, false);
    assert.equal(runStep(chapter, step, SEED, null, 'einstein').holds, true);
    const [min, max] = step.experiment.domain;
    for (const p of run.points) {
      assert.ok(p.x >= min && p.x <= max);
    }
  });

  test('the Ladenburg law is null for other formulas', () => {
    assert.equal(lawAt('wave', [], 2.47), null);
  });
});

describe('ch02 Einstein curve starts on the law when the domain begins above threshold', () => {
  test('every Ladenburg point lies on the Einstein curve segment', () => {
    const run = runStep(chapter, stepOf('ladenburg'), SEED, null, 'einstein');
    const [a, b] = run.curve;
    for (const p of run.points) {
      const t = (p.x - a.x) / (b.x - a.x);
      const onLine = a.y + t * (b.y - a.y);
      assert.ok(Math.abs(p.y - onLine) <= 1e-9);
    }
  });

  test('the curve starts at Einstein energy for the domain start', () => {
    const run = runStep(chapter, stepOf('ladenburg'), SEED, null, 'einstein');
    assert.ok(Math.abs(run.curve[0].y - energyAt(1100, 3.5)) <= 1e-12);
  });
});

describe('ch02 own experiment unchanged', () => {
  test('domain is the chart range', () => {
    assert.deepEqual(kind.domain(chapter), [400, 800]);
  });

  test('Einstein holds and wave does not', () => {
    assert.equal(kind.judge(chapter, kind.points(chapter, SEED), 'einstein').holds, true);
    assert.equal(kind.judge(chapter, kind.points(chapter, SEED), 'wave').holds, false);
  });

  test('the Einstein curve runs from threshold to 800 THz', () => {
    const w = 2.47;
    assert.deepEqual(kind.curve(chapter, 'einstein'), [
      { x: thresholdTHz(w), y: 0 },
      { x: 800, y: energyAt(800, w) },
    ]);
  });
});
