import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  curve,
  expected,
  judge,
  kind,
  points,
} from '../../src/chapters/ch11.js';
import {
  estimateAt,
  idealVisibility,
  runPhotons,
  stepCounts,
} from '../../src/chapters/ch11-photons.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch11.json');
const SEED = 7;
const SEEDS = 60;
const EINSTEIN = 'einstein';
const VISIBILITY = 'visibility';
const TOLERANCE = 1e-9;

describe('chapter 11 kind', () => {
  test('kindOf resolves the interferometer kind with 1920 photons over the run', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 1920);
    assert.deepEqual(kind.domain(chapter), [0, 2]);
    assert.deepEqual(kind.range(chapter), [0, 40]);
    assert.deepEqual(kind.thumbKeys, { x: 'ch11.thumbX', y: 'ch11.thumbY' });
  });
});

describe('chapter 11 curve', () => {
  test('Einstein is full visibility: 40 at x 0 and 1, 0 at x 0.5', () => {
    const line = curve(chapter, EINSTEIN, [0, 0.5, 1]);
    assert.ok(Math.abs(line[0].y - 40) < TOLERANCE);
    assert.ok(Math.abs(line[1].y) < TOLERANCE);
    assert.ok(Math.abs(line[2].y - 40) < TOLERANCE);
  });

  test('Wootters and Zurek use the ideal visibility', () => {
    const V = idealVisibility(chapter);
    const line = curve(chapter, VISIBILITY, [0, 0.5]);
    assert.ok(Math.abs(line[0].y - 20 * (1 + V)) < TOLERANCE);
    assert.ok(Math.abs(line[1].y - 20 * (1 - V)) < TOLERANCE);
  });

  test('other formulas have no curve', () => {
    assert.deepEqual(curve(chapter, 'nope'), []);
  });

  test('the default grid has 97 points from 0 to 2', () => {
    const line = curve(chapter, EINSTEIN);
    assert.equal(line.length, 97);
    assert.equal(line[0].x, 0);
    assert.equal(line.at(-1).x, 2);
  });
});

describe('chapter 11 expected clicks', () => {
  test('detector 2 of Einstein is 40 at x 0.5', () => {
    const [p, q] = expected(chapter, 1, 2, [0, 0.5]);
    assert.ok(Math.abs(p.y) < TOLERANCE);
    assert.ok(Math.abs(q.y - 40) < TOLERANCE);
  });

  test('the two detectors add up to 40 at every x', () => {
    const xs = [0, 0.17, 0.5, 1.3, 2];
    const d1 = expected(chapter, 0.6, 1, xs);
    const d2 = expected(chapter, 0.6, 2, xs);
    d1.forEach((p, k) => assert.ok(Math.abs(p.y + d2[k].y - 40) < TOLERANCE));
  });
});

describe('chapter 11 judgement', () => {
  test('on the nature run Wootters and Zurek hold, Einstein and unknown do not', () => {
    const estimate = estimateAt(chapter, runPhotons(chapter, SEED));
    assert.equal(judge(chapter, estimate, VISIBILITY).holds, true);
    const einstein = judge(chapter, estimate, EINSTEIN);
    assert.equal(einstein.holds, false);
    assert.equal(judge(chapter, estimate, 'nope').holds, false);
    assert.equal(einstein.worst.V, estimate.V);
    assert.equal(einstein.worst.error, estimate.error);
    assert.ok(Math.abs(einstein.worst.sigmas - (1 - estimate.V) / estimate.error) < TOLERANCE);
  });

  test('over seeds 1 to 60 Wootters and Zurek always hold and Einstein never does', () => {
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const estimate = estimateAt(chapter, runPhotons(chapter, seed));
      assert.equal(judge(chapter, estimate, VISIBILITY).holds, true, `seed ${seed}`);
      assert.equal(judge(chapter, estimate, EINSTEIN).holds, false, `seed ${seed}`);
    }
  });

  test('V 0.95 with error 0.02 holds Einstein at 2.5 sigmas and fails Wootters and Zurek', () => {
    const estimate = { V: 0.95, error: 0.02 };
    const einstein = judge(chapter, estimate, EINSTEIN);
    assert.equal(einstein.holds, true);
    assert.ok(Math.abs(einstein.worst.sigmas - 2.5) < TOLERANCE);
    assert.equal(judge(chapter, estimate, VISIBILITY).holds, false);
  });

  test('V 0.7 with error 0.03 fails Einstein and holds Wootters and Zurek', () => {
    const estimate = { V: 0.7, error: 0.03 };
    assert.equal(judge(chapter, estimate, EINSTEIN).holds, false);
    assert.equal(judge(chapter, estimate, VISIBILITY).holds, true);
  });

  test('an exact V of 1 with no error holds Einstein at 0 sigmas', () => {
    const einstein = judge(chapter, { V: 1, error: 0 }, EINSTEIN);
    assert.equal(einstein.holds, true);
    assert.equal(einstein.worst.sigmas, 0);
  });
});

describe('chapter 11 points', () => {
  test('the detector 1 clicks per step in the drawings space', () => {
    const drawn = points(chapter, SEED);
    const steps = stepCounts(chapter, runPhotons(chapter, SEED));
    assert.equal(drawn.length, 48);
    assert.ok(Object.isFrozen(drawn));
    drawn.forEach((p, k) => {
      assert.ok(Object.isFrozen(p));
      assert.ok(Math.abs(p.x - k / 24) < TOLERANCE);
      assert.equal(p.y, steps[k].d1);
      assert.equal(p.sigma, 0);
    });
  });
});
