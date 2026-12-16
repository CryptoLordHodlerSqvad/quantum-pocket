import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  curve,
  judge,
  kind,
  measurements,
  points,
  THUMB_ASPECT,
  VIEW_HALF_CM,
} from '../../src/chapters/ch09.js';
import { droplets, hypothesisPath, protonRangeCm } from '../../src/chapters/ch09-track.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch09.json');
const golden = await readJson('../../tests/physics/golden.json');
const SEED = 7;
const ELECTRON = 'electron';
const POSITIVE = 'positive';
const PROTON = 'proton';

function near(actual, expected, relative) {
  assert.ok(
    Math.abs(actual - expected) <= relative * Math.abs(expected),
    `${actual} is not within ${relative} of ${expected}`,
  );
}

describe('chapter 9 kind', () => {
  test('kindOf resolves the classical kind with three measurements', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 3);
    const [from, to] = kind.domain(chapter);
    near(from, -VIEW_HALF_CM * THUMB_ASPECT, 1e-9);
    near(to, VIEW_HALF_CM * THUMB_ASPECT, 1e-9);
    assert.deepEqual(kind.range(chapter), [-7.5, 7.5]);
    assert.deepEqual(kind.thumbKeys, { x: 'ch09.thumbX', y: 'ch09.thumbY' });
  });
});

describe('chapter 9 measurements', () => {
  test('the photograph gives 14 cm below, 5 cm above and 5 cm of track', () => {
    const measured = measurements(chapter);
    assert.deepEqual(
      measured.map((m) => m.id),
      ['below', 'above', 'length'],
    );
    near(measured[0].value, 14, 1e-9);
    near(measured[1].value, 5, 1e-9);
    near(measured[2].value, 5, 1e-9);
    assert.ok(Object.isFrozen(measured));
    assert.ok(measured.every((m) => Object.isFrozen(m)));
  });
});

describe('chapter 9 judgement', () => {
  const measured = measurements(chapter);
  const { anderson } = golden.cloud_chamber;
  const [high, low] = anderson.cases;

  test('the measured photograph holds the positive hypothesis only', () => {
    assert.equal(judge(chapter, measured, POSITIVE).holds, true);
    assert.equal(judge(chapter, measured, ELECTRON).holds, false);
    assert.equal(judge(chapter, measured, PROTON).holds, false);
    assert.equal(judge(chapter, measured, 'nope').holds, false);
  });

  test('the worst case carries the momenta, the gain and the proton gap', () => {
    const { worst } = judge(chapter, measured, POSITIVE);
    assert.equal(worst.exitAbove, true);
    near(worst.below, high.momentum, anderson.tolerance.relative);
    near(worst.above, low.momentum, anderson.tolerance.relative);
    assert.equal(worst.gain, worst.below - worst.above);
    near(worst.range, golden.range_air.anderson_proton.value, golden.range_air.anderson_proton.tolerance.relative);
    assert.equal(worst.length, 5);
    near(worst.times, 5 / protonRangeCm(chapter), 1e-12);
    assert.ok(Math.abs(worst.times - 13) < 1);
  });

  test('a tight track below and a wide one above hold the electron only', () => {
    const tight = [
      { id: 'below', value: 5 },
      { id: 'above', value: 14 },
      { id: 'length', value: 5 },
    ];
    assert.equal(judge(chapter, tight, ELECTRON).holds, true);
    assert.equal(judge(chapter, tight, POSITIVE).holds, false);
    assert.equal(judge(chapter, tight, PROTON).holds, false);
  });

  test('a short track above the plate holds the proton only', () => {
    const short = [
      { id: 'below', value: 14 },
      { id: 'above', value: 5 },
      { id: 'length', value: 0.3 },
    ];
    assert.equal(judge(chapter, short, PROTON).holds, true);
    assert.equal(judge(chapter, short, POSITIVE).holds, false);
  });

  test('without a length every hypothesis fails', () => {
    const noLength = measured.filter((m) => m.id !== 'length');
    assert.equal(judge(chapter, noLength, ELECTRON).holds, false);
    assert.equal(judge(chapter, noLength, POSITIVE).holds, false);
    assert.equal(judge(chapter, noLength, PROTON).holds, false);
  });
});

describe('chapter 9 points', () => {
  test('the droplets in the drawings space, frozen with no sigma', () => {
    const drawn = points(chapter, SEED);
    const raw = droplets(chapter, SEED);
    assert.equal(drawn.length, 78);
    assert.ok(Object.isFrozen(drawn));
    drawn.forEach((p, i) => {
      assert.ok(Object.isFrozen(p));
      assert.deepEqual(p, { x: raw[i].x, y: raw[i].y, sigma: 0 });
    });
  });
});

describe('chapter 9 curve', () => {
  test('each hypothesis draws its own path', () => {
    for (const id of [ELECTRON, POSITIVE, PROTON]) {
      assert.deepEqual(curve(chapter, 'radius', [0, 1], id), hypothesisPath(chapter, id));
    }
    assert.notDeepEqual(hypothesisPath(chapter, ELECTRON), hypothesisPath(chapter, POSITIVE));
    assert.notDeepEqual(hypothesisPath(chapter, POSITIVE), hypothesisPath(chapter, PROTON));
  });

  test('no hypothesis id gives no curve', () => {
    assert.deepEqual(curve(chapter, 'radius', [0, 1], undefined), []);
  });
});
