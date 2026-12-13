import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  binCount,
  beyondFraction,
  countBeyond,
  curve,
  expectedPerBin,
  judge,
  kind,
  measure,
  points,
  stack,
  thumbPoints,
  unitPm,
} from '../../src/chapters/ch08.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch08.json');
const golden = await readJson('../../tests/physics/golden.json');
const { ground_probability_beyond_53pm_reduced_mass: beyondGolden } = golden.hydrogen;
const { bohr_radius: bohrGolden } = golden.constants;
const SEED = 7;
const CHART = ['bohr-radius', 'charge-density', 'position-probability'];

const near = (actual, expected, relative = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) <= relative * Math.abs(expected),
    `expected ${actual} to be within ${relative} relative of ${expected}`,
  );

const beyond53 = (radii) => radii.filter((r) => r > 53).length;

describe('chapter 8 kind', () => {
  test('kindOf resolves the orbital kind with 100 measurements on 0-400 pm', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 100);
    assert.deepEqual(kind.domain(chapter), [0, 400]);
    assert.deepEqual(kind.range(chapter), [0, 25]);
    assert.equal(binCount(chapter), 40);
  });
});

describe('chapter 8 probability', () => {
  test('beyond 53 pm matches the golden reduced-mass value and rounds to 68', () => {
    near(beyondFraction(chapter), beyondGolden.value, beyondGolden.tolerance.relative);
    assert.equal(Math.round(100 * beyondFraction(chapter)), 68);
  });
});

describe('chapter 8 measurements', () => {
  test('100 frozen positive distances, same seed same, another seed different', () => {
    const radii = measure(chapter, SEED);
    assert.equal(radii.length, 100);
    assert.ok(Object.isFrozen(radii));
    assert.ok(radii.every((r) => r > 0));
    assert.deepEqual(measure(chapter, SEED), radii);
    assert.notDeepEqual(measure(chapter, 8), radii);
  });

  test('countBeyond counts the radii above 53 pm', () => {
    const radii = measure(chapter, SEED);
    assert.equal(countBeyond(chapter, radii), beyond53(radii));
  });

  test('stack places dots in bins and drops measurements at or beyond 400 pm', () => {
    assert.deepEqual(stack(chapter, [5, 7, 15, 405]), [
      { x: 5, y: 0.5, sigma: 0 },
      { x: 5, y: 1.5, sigma: 0 },
      { x: 15, y: 0.5, sigma: 0 },
      null,
    ]);
  });

  test('points has one dot per measured radius below 400 pm', () => {
    const radii = measure(chapter, SEED);
    assert.equal(points(chapter, SEED).length, radii.filter((r) => r < 400).length);
  });
});

describe('chapter 8 curves', () => {
  test('the bohr-radius curve is a vertical segment at the golden orbit radius', () => {
    const segment = curve(chapter, 'bohr-radius');
    assert.equal(segment.length, 2);
    near(segment[0].x, bohrGolden.value, bohrGolden.tolerance.relative);
    near(segment[1].x, bohrGolden.value, bohrGolden.tolerance.relative);
    assert.deepEqual([segment[0].y, segment[1].y], [0, 25]);
  });

  test('the density curve equals the probability curve and peaks near the unit length', () => {
    const density = curve(chapter, 'charge-density');
    assert.deepEqual(density, curve(chapter, 'position-probability'));
    assert.equal(density.length, 161);
    const top = density.reduce((a, b) => (b.y > a.y ? b : a));
    assert.ok(Math.abs(top.x - unitPm()) <= 2.5);
  });

  test('expected count per bin matches 100 * 10 * 4 / (e^2 a) at the unit length', () => {
    near(expectedPerBin(chapter, unitPm()), (100 * 10 * 4) / (Math.E ** 2 * unitPm()), 1e-9);
  });

  test('unknown formulas have no curve', () => {
    assert.deepEqual(curve(chapter, 'nope'), []);
  });
});

describe('chapter 8 expected dots', () => {
  test('position-probability gives 100 dots at half-integer heights on bin centres', () => {
    const dots = thumbPoints(chapter, 'position-probability');
    assert.equal(dots.length, 100);
    dots.forEach((d) => {
      assert.ok(Number.isInteger(d.x / 10 - 0.5));
      assert.ok(Number.isInteger(d.y - 0.5));
    });
  });

  test('charge-density gives no expected dots', () => {
    assert.deepEqual(thumbPoints(chapter, 'charge-density'), []);
  });
});

describe('chapter 8 judgement', () => {
  test('only the probability hypothesis holds on the nature run', () => {
    const radii = measure(chapter, SEED);
    assert.equal(judge(chapter, radii, 'position-probability').holds, true);
    assert.equal(judge(chapter, radii, 'bohr-radius').holds, false);
    assert.equal(judge(chapter, radii, 'charge-density').holds, false);
    assert.equal(judge(chapter, radii, 'nope').holds, false);
  });

  test('worst reports the counts, the expected count and the orbit', () => {
    const radii = measure(chapter, SEED);
    const { worst } = judge(chapter, radii, 'position-probability');
    const beyond = beyond53(radii);
    assert.equal(worst.count, 100);
    assert.equal(worst.beyond, beyond);
    assert.equal(worst.within, 100 - beyond);
    assert.equal(worst.expected, 68);
    assert.equal(worst.radius, 53);
    near(worst.orbit, bohrGolden.value, bohrGolden.tolerance.relative);
  });

  test('probability holds and the other two never do over seeds 1 to 300', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const radii = measure(chapter, seed);
      assert.equal(judge(chapter, radii, 'position-probability').holds, true, `seed ${seed}`);
      for (const formula of CHART.slice(0, 2)) {
        assert.equal(judge(chapter, radii, formula).holds, false, `seed ${seed} ${formula}`);
      }
    }
  });

  test('all radii at the golden orbit radius hold the ring and fail the probability', () => {
    const radii = Array.from({ length: 100 }, () => bohrGolden.value);
    assert.equal(judge(chapter, radii, 'bohr-radius').holds, true);
    assert.equal(judge(chapter, radii, 'position-probability').holds, false);
  });

  test('all radii at 60 pm fail the probability', () => {
    const radii = Array.from({ length: 100 }, () => 60);
    assert.equal(judge(chapter, radii, 'position-probability').holds, false);
  });
});
