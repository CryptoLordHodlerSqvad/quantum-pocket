import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  curve,
  energyAt,
  frequencyTHz,
  kind,
  points,
  sampleWorkFunction,
  thresholdTHz,
} from '../../src/chapters/ch02.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch02.json');
const W = sampleWorkFunction(chapter);
const RATE = chapter.experiment.rate;
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const CHART_X_MAX = 800;

const byId = (list, id) => list.find((p) => p.id === id);

describe('chapter 2 kind', () => {
  test('kindOf resolves the photoelectric kind with three lights', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 3);
  });

  test('frequencies in THz from wavelength and work function', () => {
    assert.ok(Math.abs(frequencyTHz(6.235e-7) - 480.8) <= 0.1);
    assert.ok(Math.abs(frequencyTHz(4.047e-7) - 740.8) <= 0.1);
    assert.ok(Math.abs(thresholdTHz(W) - 597.2) <= 0.2);
  });
});

describe('chapter 2 points', () => {
  test('red and green are below threshold and free no electron', () => {
    const list = points(chapter, 1);
    for (const id of ['red', 'green']) {
      const p = byId(list, id);
      assert.equal(p.emitted, false);
      assert.equal(p.energy, null);
      assert.equal(p.y, 0);
      assert.deepEqual(p.times, []);
    }
  });

  test('violet frees electrons at 0.59 eV at increasing instants in the window', () => {
    const violet = byId(points(chapter, 1), 'violet');
    assert.equal(violet.emitted, true);
    assert.equal(Number(violet.energy.toFixed(2)), 0.59);
    assert.equal(violet.y, violet.energy);
    const { times } = violet;
    assert.ok(times.every((t, k) => t >= 0 && t < 3 && (k === 0 || t > times[k - 1])));
  });

  test('same seed gives the same points', () => {
    assert.deepEqual(points(chapter, 5), points(chapter, 5));
  });

  test('mean violet count over 200 seeds is 9 within 3 sigma', () => {
    const counts = SEEDS.map((seed) => byId(points(chapter, seed), 'violet').times.length);
    const mean = counts.reduce((a, b) => a + b, 0) / SEEDS.length;
    const expected = RATE * 3;
    const sigma = Math.sqrt(expected / SEEDS.length);
    assert.ok(Math.abs(mean - expected) <= 3 * sigma, `mean ${mean}`);
  });
});

describe('chapter 2 curve', () => {
  test('Einstein line starts at the threshold and ends at 800 THz', () => {
    const [first, second] = curve(chapter, 'einstein');
    assert.deepEqual(first, { x: thresholdTHz(W), y: 0 });
    assert.equal(second.x, CHART_X_MAX);
    assert.equal(second.y, energyAt(CHART_X_MAX, W));
  });

  test('the wave hypothesis has no curve', () => {
    assert.deepEqual(curve(chapter, 'wave'), []);
  });
});

describe('chapter 2 judgement', () => {
  test('Einstein holds on the nature run', () => {
    assert.equal(kind.judge(chapter, points(chapter, 1), 'einstein').holds, true);
  });

  test('the wave fails on the red light, which frees nothing', () => {
    const { holds, worst } = kind.judge(chapter, points(chapter, 1), 'wave');
    assert.equal(holds, false);
    assert.equal(worst.id, 'red');
    assert.equal(worst.count, 0);
    assert.equal(worst.seconds, 3);
    assert.equal(worst.predicted, null);
  });
});
