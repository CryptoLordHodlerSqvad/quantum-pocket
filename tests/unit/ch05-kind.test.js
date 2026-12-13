import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  atomTimes,
  curve,
  halfLength,
  judge,
  kind,
  lipHalfWidth,
  points,
  separationMm,
  spinUp,
} from '../../src/chapters/ch05.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch05.json');
const golden = await readJson('../../tests/physics/golden.json');
const SG = golden.stern_gerlach;
const SEED = 7;
const GRID = 10000;

describe('chapter 5 kind', () => {
  test('kindOf resolves the Stern-Gerlach kind with 240 atoms on the plate', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 240);
    assert.deepEqual(kind.domain(chapter), [-0.6, 0.6]);
    assert.deepEqual(kind.range(chapter), [-0.15, 0.15]);
  });

  test('separation at the chapter speed matches the golden 660 m/s case', () => {
    const golden660 = SG.trace_separation.cases.find(
      (c) => c.speed === chapter.experiment.speedMetresPerSecond,
    );
    const tolerance = Math.abs(golden660.value) * SG.trace_separation.tolerance.relative;
    assert.ok(Math.abs(separationMm(chapter) - golden660.value) <= tolerance);
  });
});

describe('chapter 5 spin', () => {
  test('P(up) equals (1 + cos theta) / 2 on a grid of u', () => {
    for (const c of [-1, -0.5, 0, 0.5, 1]) {
      let up = 0;
      for (let k = 0; k < GRID; k += 1) if (spinUp(c, (k + 0.5) / GRID)) up += 1;
      assert.ok(Math.abs(up / GRID - (1 + c) / 2) <= 1e-3, `cos theta = ${c}`);
    }
  });

  test('the poles are certain: up at +1, down at -1', () => {
    assert.equal(spinUp(1, 0.999), true);
    assert.equal(spinUp(-1, 0.001), false);
  });
});

describe('chapter 5 points', () => {
  test('240 frozen atoms inside the trace length, each on its lip', () => {
    const L = halfLength(chapter);
    const list = points(chapter, SEED);
    assert.equal(list.length, 240);
    assert.ok(Object.isFrozen(list));
    for (const atom of list) {
      assert.ok(Object.isFrozen(atom));
      assert.ok(Math.abs(atom.x) <= L);
      assert.equal(atom.y, (atom.up ? 1 : -1) * lipHalfWidth(chapter, atom.x));
    }
  });

  test('same seed gives the same points, another seed different ones', () => {
    assert.deepEqual(points(chapter, SEED), points(chapter, SEED));
    assert.notDeepEqual(points(chapter, SEED), points(chapter, 8));
  });

  test('the up fraction of 100 000 atoms is unpolarised within sigma_limit', () => {
    const big = { ...chapter, experiment: { ...chapter.experiment, atoms: 100000 } };
    const list = points(big, 1);
    const up = list.filter((atom) => atom.up).length / list.length;
    const sigma = Math.sqrt(0.25 / list.length);
    const limit = golden.thresholds.sigma_limit.value * sigma;
    assert.ok(Math.abs(up - SG.unpolarised_up.value) <= limit);
  });
});

describe('chapter 5 lips', () => {
  test('the separation is widest at the centre and zero at and beyond the ends', () => {
    const L = halfLength(chapter);
    assert.equal(lipHalfWidth(chapter, 0), separationMm(chapter) / 2);
    assert.equal(lipHalfWidth(chapter, L), 0);
    assert.equal(lipHalfWidth(chapter, -L), 0);
    assert.equal(lipHalfWidth(chapter, 2 * L), 0);
  });
});

describe('chapter 5 judgement', () => {
  test('Bohr holds on the nature run and the classical band does not', () => {
    const list = points(chapter, SEED);
    const bohr = judge(chapter, list, 'bohr');
    assert.equal(bohr.holds, true);
    assert.equal(bohr.worst.between, 0);
    assert.equal(bohr.worst.upper + bohr.worst.lower, 240);
    assert.equal(bohr.worst.upper, list.filter((atom) => atom.up).length);
    assert.equal(judge(chapter, list, 'classical').holds, false);
  });

  test('one atom at the centre breaks Bohr and holds the classical band', () => {
    const list = [...points(chapter, SEED), { x: 0, y: 0, sigma: 0, up: true }];
    assert.equal(judge(chapter, list, 'bohr').holds, false);
    const classical = judge(chapter, list, 'classical');
    assert.equal(classical.holds, true);
    assert.equal(classical.worst.between, 1);
  });
});

describe('chapter 5 curve', () => {
  test('Bohr curve is the closed outline of the two lips', () => {
    const L = halfLength(chapter);
    const outline = curve(chapter, 'bohr');
    assert.equal(outline.length, 98);
    assert.equal(outline[0].x, -L);
    assert.equal(Math.abs(outline[0].y), 0);
    assert.equal(outline[97].x, -L);
    assert.equal(Math.abs(outline[97].y), 0);
    assert.ok(Math.abs(outline[24].x) <= 1e-12);
    assert.ok(Math.abs(outline[24].y - separationMm(chapter) / 2) <= 1e-12);
    assert.ok(outline.slice(0, 49).every((p) => p.y >= 0));
    assert.ok(outline.slice(49).every((p) => p.y <= 0));
  });

  test('classical curve is vertical hatching alternating up and down', () => {
    const hatch = curve(chapter, 'classical');
    assert.equal(hatch.length, 98);
    for (let k = 0; k < hatch.length; k += 2) {
      const [a, b] = [hatch[k], hatch[k + 1]];
      assert.equal(a.x, b.x);
      const h = lipHalfWidth(chapter, a.x);
      const [first, second] = k % 4 === 0 ? [-h, h] : [h, -h];
      assert.equal(a.y, first);
      assert.equal(b.y, second);
    }
    assert.ok(hatch.every((p, k) => k === 0 || p.x >= hatch[k - 1].x));
  });

  test('other formulas have no curve', () => {
    assert.deepEqual(curve(chapter, 'nope'), []);
  });
});

describe('chapter 5 times', () => {
  test('slow atoms every 300 ms, then fast ones every 25 ms', () => {
    const times = atomTimes(240);
    assert.equal(times.length, 240);
    assert.equal(times[0], 300);
    assert.equal(times[9], 3000);
    assert.equal(times[10], 3025);
    assert.equal(times[239], 8750);
  });
});
