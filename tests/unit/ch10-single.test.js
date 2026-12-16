import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { kind } from '../../src/chapters/ch10.js';
import {
  exactDelta,
  isSingleChannel,
  passBothRatio,
  singleJudge,
  singlePoints,
} from '../../src/chapters/ch10-single.js';
import { runStep } from '../../src/chapters/steps.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch10.json');
const freedmanClauser = chapter.steps.find((s) => s.id === 'freedmanClauser');
const scope = { ...chapter, experiment: freedmanClauser.experiment };
const LOCAL = 'local';
const QUANTUM = 'quantum';
const SEEDS = 300;
const QUANTUM_MIN_HOLDS = 295;
const TOLERANCE = 1e-4;

describe('chapter 10 single-channel ratios', () => {
  test('pass-both ratios at 22.5 and 67.5 deg and their delta', () => {
    assert.ok(Math.abs(passBothRatio(scope, 22.5) - 0.4018) < TOLERANCE);
    assert.ok(Math.abs(passBothRatio(scope, 67.5) - 0.1007) < TOLERANCE);
    assert.ok(Math.abs(exactDelta(scope) - 0.0511) < TOLERANCE);
  });

  test('the single-channel experiment is detected, the CHSH one is not', () => {
    assert.equal(isSingleChannel(scope.experiment), true);
    assert.equal(isSingleChannel(chapter.experiment), false);
  });
});

describe('chapter 10 single-channel points', () => {
  test('one point per checkpoint at log2 of the pairs, last sigma about 0.008', () => {
    const drawn = singlePoints(scope, 1);
    assert.equal(drawn.length, 5);
    assert.deepEqual(
      drawn.map((p) => p.x),
      freedmanClauser.experiment.singleChannel.checkpoints.map((n) => Math.log2(n)),
    );
    const last = drawn.at(-1).sigma;
    assert.ok(last > 0.007 && last < 0.009, `sigma ${last}`);
  });

  test('same seed gives the same points', () => {
    assert.deepEqual(singlePoints(scope, 42), singlePoints(scope, 42));
  });
});

describe('chapter 10 single-channel runs', () => {
  test('local holds on no seed, the last delta lies in the paper range', () => {
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const run = runStep(chapter, freedmanClauser, seed);
      assert.equal(run.holds, false, `seed ${seed}`);
      const y = run.points.at(-1).y;
      assert.ok(y > 0.02 && y < 0.085, `seed ${seed}: ${y}`);
    }
  });

  test('quantum holds on at least 295 of 300 seeds', () => {
    let holds = 0;
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      if (runStep(chapter, freedmanClauser, seed, null, QUANTUM).holds) holds += 1;
    }
    assert.ok(holds >= QUANTUM_MIN_HOLDS, `holds ${holds}`);
  });

  test('the local curve is flat at zero', () => {
    const { curve } = runStep(chapter, freedmanClauser, 1);
    assert.ok(curve.length > 0);
    for (const p of curve) assert.equal(p.y, 0);
  });

  test('the chart total counts both angles', () => {
    assert.equal(kind.total(scope), 2 * freedmanClauser.experiment.singleChannel.pairsPerAngle);
    assert.equal(kind.total(chapter), chapter.experiment.run.pairs);
  });
});

describe('chapter 10 single-channel judgement', () => {
  test('local holds for a negative delta and fails for 0.05', () => {
    assert.equal(singleJudge(scope, [{ x: 0, y: -0.01, sigma: 0.008 }], LOCAL).holds, true);
    assert.equal(singleJudge(scope, [{ x: 0, y: 0.05, sigma: 0.008 }], LOCAL).holds, false);
  });
});
