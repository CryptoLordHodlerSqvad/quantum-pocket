import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { curve, judge, kind, pairTicks, points } from '../../src/chapters/ch10.js';
import { checkpointsOf, estimateAt, idealS, runPairs } from '../../src/chapters/ch10-pairs.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch10.json');
const SEED = 7;
const SEEDS = 100;
const LOCAL = 'local';
const QUANTUM = 'quantum';
const TOLERANCE = 1e-9;

describe('chapter 10 kind', () => {
  test('kindOf resolves the bell kind with 2048 pairs over the run', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 2048);
    assert.deepEqual(kind.domain(chapter), [3, 11]);
    assert.deepEqual(kind.range(chapter), [0, 4]);
    assert.deepEqual(kind.thumbKeys, { x: 'ch10.thumbX', y: 'ch10.thumbY' });
  });

  test('pair ticks are 8, 32, 128, 512 and 2048', () => {
    assert.deepEqual(pairTicks(chapter), [8, 32, 128, 512, 2048]);
  });
});

describe('chapter 10 curve', () => {
  test('local is a flat line at the wall over the domain', () => {
    assert.deepEqual(curve(chapter, LOCAL), [
      { x: 3, y: 2 },
      { x: 11, y: 2 },
    ]);
  });

  test('quantum is a flat line at the ideal value over the given xs', () => {
    const line = curve(chapter, QUANTUM, [3, 7, 11]);
    assert.equal(line.length, 3);
    for (const p of line) assert.equal(p.y, idealS(chapter));
  });

  test('other formulas have no curve', () => {
    assert.deepEqual(curve(chapter, 'nope'), []);
  });
});

describe('chapter 10 judgement', () => {
  test('on seed 7 quantum holds, local does not', () => {
    const estimate = estimateAt(runPairs(chapter, SEED), 2048);
    const quantum = judge(chapter, estimate, QUANTUM);
    const local = judge(chapter, estimate, LOCAL);
    assert.equal(quantum.holds, true);
    assert.equal(local.holds, false);
    assert.equal(judge(chapter, estimate, 'nope').holds, false);
    assert.equal(quantum.worst.S, estimate.S);
    assert.equal(quantum.worst.error, estimate.error);
    assert.ok(Math.abs(local.worst.sigmas - (estimate.S - 2) / estimate.error) <= TOLERANCE);
  });

  test('over 100 seeds quantum always holds and local never does', () => {
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const estimate = estimateAt(runPairs(chapter, seed), 2048);
      assert.equal(judge(chapter, estimate, QUANTUM).holds, true, `seed ${seed}`);
      assert.equal(judge(chapter, estimate, LOCAL).holds, false, `seed ${seed}`);
    }
  });

  test('a low estimate with a small error holds local with 2 sigmas', () => {
    const { holds, worst } = judge(chapter, { S: 2.1, error: 0.05 }, LOCAL);
    assert.equal(holds, true);
    assert.ok(Math.abs(worst.sigmas - 2) <= TOLERANCE);
    assert.equal(judge(chapter, { S: 2.1, error: 0.05 }, QUANTUM).holds, false);
  });

  test('an estimate at the ideal value holds quantum and fails local', () => {
    const estimate = { S: 2.83, error: 0.06 };
    assert.equal(judge(chapter, estimate, LOCAL).holds, false);
    assert.equal(judge(chapter, estimate, QUANTUM).holds, true);
  });
});

describe('chapter 10 points', () => {
  test('one frozen point per checkpoint, at log2 of the pairs', () => {
    const drawn = points(chapter, SEED);
    const checkpoints = checkpointsOf(chapter, runPairs(chapter, SEED));
    assert.equal(drawn.length, 6);
    assert.ok(Object.isFrozen(drawn));
    assert.deepEqual(
      drawn.map((p) => p.x),
      [6, 7, 8, 9, 10, 11],
    );
    drawn.forEach((p, k) => {
      assert.ok(Object.isFrozen(p));
      assert.equal(p.y, checkpoints[k].S);
      assert.equal(p.sigma, checkpoints[k].error);
    });
  });
});
