import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { bellPair } from '../../src/engine/qubit2.js';
import { SETTINGS, chshEstimate, createTallies, measurePairs } from '../../src/engine/bell.js';
import { createStream } from '../../src/engine/rng.js';
import {
  checkpointsOf,
  crackAt,
  estimateAt,
  idealS,
  passShares,
  radians,
  runPairs,
  trace,
} from '../../src/chapters/ch10-pairs.js';

const readJson = async (path) => JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));
const golden = await readJson('../physics/golden.json');
const chapter = await readJson('../../data/chapters/ch10.json');
const SEED = 7;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;
const pairs = runPairs(chapter, SEED);
const last = pairs.length;

function handMade() {
  return Array.from({ length: last }, (_, i) => Object.freeze({ setting: i % SETTINGS.length, a: 1, b: 1 }));
}

describe('runPairs', () => {
  test('2048 frozen pairs, setting i % 4, results 1 or -1', () => {
    assert.equal(pairs.length, chapter.experiment.run.pairs);
    assert.ok(Object.isFrozen(pairs));
    pairs.forEach((p, i) => {
      assert.equal(p.setting, i % 4);
      assert.ok(p.a === 1 || p.a === -1);
      assert.ok(p.b === 1 || p.b === -1);
      assert.ok(Object.isFrozen(p));
    });
  });

  test('same seed gives the same pairs, another seed differs', () => {
    assert.deepEqual(runPairs(chapter, SEED), pairs);
    assert.notDeepEqual(runPairs(chapter, 8), pairs);
  });
});

describe('estimates from the run', () => {
  test('estimateAt matches the engine loop for 8, 64 and 2048 pairs', () => {
    for (const n of [8, 64, last]) {
      const engine = chshEstimate(
        measurePairs(createTallies(), bellPair(), radians(chapter.experiment.angles), n, createStream(SEED, 'physics')),
      );
      assert.deepEqual(estimateAt(pairs, n), engine);
    }
  });

  test('no estimate below 2 pairs per setting', () => {
    assert.equal(estimateAt(pairs, 7), null);
    assert.notEqual(estimateAt(pairs, 8), null);
  });

  test('final estimate lies within sigma limit of 2 sqrt 2', () => {
    const e = estimateAt(pairs, last);
    assert.ok(Math.abs(e.S - golden.bell.chsh_ideal.value) <= SIGMA_LIMIT * e.error);
  });

  test('idealS equals golden and chapter values', () => {
    const s = idealS(chapter);
    assert.ok(Math.abs(s - golden.bell.chsh_ideal.value) <= golden.bell.chsh_ideal.tolerance.absolute);
    assert.ok(Math.abs(s - chapter.experiment.idealS) <= 1e-4);
  });
});

describe('passShares', () => {
  test('null for no pairs', () => {
    assert.equal(passShares(pairs, 0), null);
  });

  test('each side passes half within sigma limit', () => {
    const shares = passShares(pairs, last);
    const tolerance = SIGMA_LIMIT * Math.sqrt(0.25 / last);
    assert.ok(Math.abs(shares.left - 0.5) <= tolerance);
    assert.ok(Math.abs(shares.right - 0.5) <= tolerance);
  });
});

describe('trace', () => {
  test('511 points from 8 pairs, every 4 pairs, last equal to the final estimate', () => {
    const points = trace(chapter, pairs);
    assert.equal(points.length, 511);
    assert.equal(points[0].pairs, 8);
    points.forEach((p) => assert.equal(p.pairs % 4, 0));
    const end = estimateAt(pairs, last);
    assert.equal(points.at(-1).S, end.S);
    assert.equal(points.at(-1).error, end.error);
  });

  test('a count limits the trace', () => {
    assert.equal(trace(chapter, pairs, 100).at(-1).pairs, 100);
  });
});

describe('checkpoints and crack', () => {
  test('checkpoints at 64..2048 with decreasing error', () => {
    const points = checkpointsOf(chapter, pairs);
    assert.deepEqual(points.map((p) => p.pairs), [64, 128, 256, 512, 1024, 2048]);
    points.slice(1).forEach((p, i) => assert.ok(p.error < points[i].error));
  });

  test('a count of 300 keeps 3 checkpoints', () => {
    assert.equal(checkpointsOf(chapter, pairs, 300).length, 3);
  });

  test('crack is one of the checkpoints', () => {
    const crack = crackAt(chapter, pairs);
    assert.ok(checkpointsOf(chapter, pairs).some((p) => p.pairs === crack));
  });

  test('over seeds 1 to 100 the crack comes by 512 pairs', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const crack = crackAt(chapter, runPairs(chapter, seed));
      assert.notEqual(crack, null, `seed ${seed}`);
      assert.ok(crack <= 512, `seed ${seed} cracked at ${crack}`);
    }
  });

  test('no crack below 64 pairs', () => {
    assert.equal(crackAt(chapter, pairs, 32), null);
  });

  test('an estimate exactly on the wall does not crack it', () => {
    const flat = handMade();
    const e = estimateAt(flat, last);
    assert.equal(e.S, 2);
    assert.equal(e.error, 0);
    assert.equal(crackAt(chapter, flat), null);
  });
});
