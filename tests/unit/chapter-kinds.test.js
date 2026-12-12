import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { kind, judge, lawCurve, measurePoints } from '../../src/chapters/ch01.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const ch01 = await readJson('../../data/chapters/ch01.json');
const SEED = 7;

describe('chapter kinds', () => {
  test('the radiation engine resolves to the chapter 1 kind', () => {
    assert.equal(kindOf(ch01), kind);
  });

  test('an unknown engine throws RangeError', () => {
    assert.throws(() => kindOf({ engine: 'nope' }), RangeError);
  });

  test('total is the number of temperatures', () => {
    assert.equal(kind.total(ch01), 8);
  });

  test('points carry x and y on top of the measured fields', () => {
    const points = kind.points(ch01, SEED);
    const measured = measurePoints(ch01.experiment, SEED);
    assert.equal(points.length, 8);
    points.forEach((point, i) => {
      assert.equal(point.x, point.temperature);
      assert.equal(point.y, point.value);
      assert.equal(point.y, measured[i].value);
    });
  });

  test('curve follows the law over the chapter temperatures', () => {
    const curve = kind.curve(ch01, 'planck');
    const expected = lawCurve('planck', ch01.experiment, ch01.experiment.temperatures);
    assert.equal(curve.length, 8);
    curve.forEach((point, i) => {
      assert.equal(point.x, ch01.experiment.temperatures[i]);
      assert.equal(point.y, expected[i].value);
    });
  });

  test('judge matches the chapter 1 judge', () => {
    assert.deepEqual(
      kind.judge(ch01, kind.points(ch01, SEED), 'planck'),
      judge(measurePoints(ch01.experiment, SEED), 'planck', ch01.experiment),
    );
  });
});
