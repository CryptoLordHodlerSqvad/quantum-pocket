import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  curve,
  judge,
  kind,
  lineWeights,
  peakOf,
  points,
  scanGrid,
  shiftAt,
  shiftedLine,
  spectrum,
  targetCharge,
} from '../../src/chapters/ch06.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch06.json');
const golden = await readJson('../../tests/physics/golden.json');
const { shift, molybdenum_ka_at_90: mo, unshifted_fraction: unshiftedGolden } = golden.compton;
const SEED = 7;

const near = (actual, expected, relative = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) <= relative * Math.abs(expected),
    `expected ${actual} to be within ${relative} relative of ${expected}`,
  );

describe('chapter 6 kind', () => {
  test('kindOf resolves the compton kind with 41 readings on 69-77 pm', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 41);
    assert.deepEqual(kind.domain(chapter), [69, 77]);
    assert.deepEqual(kind.range(chapter), [0, 1.2]);
  });
});

describe('chapter 6 scan', () => {
  test('scan grid runs from 69 to 77 pm in 0.2 pm steps', () => {
    const grid = scanGrid(chapter);
    assert.equal(grid.length, 41);
    assert.equal(grid[0], 69);
    assert.equal(grid[20], 73);
    assert.equal(grid[40], 77);
    for (let i = 1; i < grid.length; i += 1) {
      assert.ok(Math.abs(grid[i] - grid[i - 1] - 0.2) <= 1e-9);
    }
  });
});

describe('chapter 6 lines', () => {
  test('shift and shifted line match the golden Compton shifts', () => {
    for (const c of shift.cases) {
      near(shiftAt(c.angle), c.value, shift.tolerance.relative);
      near(shiftedLine(chapter, c.angle), 70.8 + c.value);
    }
  });

  test('shifted line at 90 deg matches the golden molybdenum value', () => {
    near(shiftedLine(chapter, 90), mo.cases[0].value, mo.tolerance.relative);
  });

  test('graphite weight at 90 deg matches the golden unshifted fraction', () => {
    const golden90 = unshiftedGolden.cases.find((c) => c.Z === 6 && c.angle === 90);
    const { unshifted, shifted } = lineWeights(chapter, 'graphite', 90);
    near(unshifted, golden90.value, unshiftedGolden.tolerance.relative);
    near(unshifted + shifted, 1, 1e-12);
  });

  test('lead scatters mostly unshifted at 90 deg, graphite mostly shifted', () => {
    assert.ok(lineWeights(chapter, 'lead', 90).unshifted > 0.5);
    assert.ok(lineWeights(chapter, 'graphite', 90).unshifted < 0.5);
  });

  test('target charge is looked up by id and unknown ids throw', () => {
    assert.equal(targetCharge(chapter, 'lead'), 82);
    assert.throws(() => targetCharge(chapter, 'gold'), RangeError);
  });
});

describe('chapter 6 readings', () => {
  test('readings sit on the scan grid with a frozen shape', () => {
    const list = points(chapter, SEED);
    const grid = scanGrid(chapter);
    assert.equal(list.length, 41);
    assert.ok(Object.isFrozen(list));
    list.forEach((p, i) => {
      assert.equal(p.x, grid[i]);
      assert.equal(p.sigma, 0);
      assert.ok(Object.isFrozen(p));
    });
  });

  test('same seed gives the same readings, another seed different ones', () => {
    assert.deepEqual(points(chapter, SEED), points(chapter, SEED));
    assert.notDeepEqual(points(chapter, SEED), points(chapter, 8));
  });

  test('each reading stays within 6 noise sigmas of the spectrum', () => {
    const clean = spectrum(chapter, 'graphite', 90);
    for (const p of points(chapter, SEED)) {
      assert.ok(Math.abs(p.y - clean(p.x)) < 6 * chapter.experiment.noise);
    }
  });

  test('peakOf takes the first of equal highest readings', () => {
    assert.deepEqual(peakOf([{ x: 1, y: 2 }, { x: 2, y: 5 }, { x: 3, y: 5 }]), { x: 2, y: 5 });
  });
});

describe('chapter 6 judgement', () => {
  test('compton holds on the nature run and thomson does not', () => {
    const list = points(chapter, SEED);
    assert.equal(judge(chapter, list, 'compton').holds, true);
    assert.equal(judge(chapter, list, 'thomson').holds, false);
    assert.equal(judge(chapter, list, 'nope').holds, false);
  });

  test('worst reading reports the peak, the shift and the unshifted line', () => {
    const { worst } = judge(chapter, points(chapter, SEED), 'compton');
    near(worst.peak, 73.2, 1e-9 / 73.2);
    assert.equal(worst.lambda0, 70.8);
    near(worst.shift, 2.4, 1e-9 / 2.4);
  });

  test('compton holds and thomson never does over seeds 1 to 300', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const list = points(chapter, seed);
      assert.equal(judge(chapter, list, 'compton').holds, true, `seed ${seed}`);
      assert.equal(judge(chapter, list, 'thomson').holds, false, `seed ${seed}`);
    }
  });

  test('the peak at 135 deg lands on the shifted line', () => {
    const peak = peakOf(points(chapter, SEED, 135));
    assert.ok(Math.abs(peak.x - shiftedLine(chapter, 135)) <= 0.5);
  });
});

describe('chapter 6 curve', () => {
  test('thomson curve has the given points and peaks on the unshifted line', () => {
    const line = curve(chapter, 'thomson', [69, 70.8, 77]);
    assert.equal(line.length, 3);
    near(line[1].y, chapter.experiment.background + 1, 1e-12);
  });

  test('compton curve has 161 points with its highest one on the shifted line', () => {
    const line = curve(chapter, 'compton');
    assert.equal(line.length, 161);
    const top = line.reduce((a, b) => (b.y > a.y ? b : a));
    assert.ok(Math.abs(top.x - shiftedLine(chapter, 90)) <= 0.05);
  });

  test('a curve at 135 deg peaks at its own shifted line', () => {
    const [point] = curve(chapter, 'compton', [shiftedLine(chapter, 135)], 135);
    near(point.y, chapter.experiment.background + 1, 1e-12);
  });

  test('unknown formulas have no curve', () => {
    assert.deepEqual(curve(chapter, 'nope'), []);
  });
});
