import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { curve, judge, kind, plateLines, points } from '../../src/chapters/ch04.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch04.json');
const golden = await readJson('../../tests/physics/golden.json');
const balmer = golden.hydrogen.balmer_vacuum_reduced_mass;
const SEED = 7;

const nmOf = (n) => plateLines(chapter).find((line) => line.n === n).nm;

describe('chapter 4 kind', () => {
  test('kindOf resolves the hydrogen kind with 60 photons on 380-700 nm', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 60);
    assert.deepEqual(kind.domain(chapter), [380, 700]);
    assert.deepEqual(kind.range(chapter), [0, 1.2]);
  });

  test('plate lines are the Balmer n = 3 to 9 and match the golden wavelengths', () => {
    assert.deepEqual(
      plateLines(chapter).map((line) => line.n),
      [3, 4, 5, 6, 7, 8, 9],
    );
    for (const { n, value } of balmer.cases.filter((c) => c.n <= 7)) {
      assert.ok(Math.abs(nmOf(n) - value) <= balmer.tolerance.absolute, `n = ${n}`);
    }
  });
});

describe('chapter 4 points', () => {
  test('each photon lands on a plate line with a height in [0, 1)', () => {
    const list = points(chapter, SEED);
    assert.equal(list.length, 60);
    for (const p of list) {
      assert.equal(p.x, nmOf(p.n));
      assert.ok(p.y >= 0 && p.y < 1);
    }
  });

  test('same seed gives the same points, another seed different ones', () => {
    assert.deepEqual(points(chapter, SEED), points(chapter, SEED));
    assert.notDeepEqual(points(chapter, SEED), points(chapter, 8));
  });
});

describe('chapter 4 judgement', () => {
  test('Bohr holds on the nature run and Larmor does not', () => {
    const list = points(chapter, SEED);
    const bohr = judge(chapter, list, 'bohr');
    assert.equal(bohr.holds, true);
    assert.equal(bohr.worst.between, 0);
    assert.equal(bohr.worst.count, 60);
    assert.ok(Number.isInteger(bohr.worst.lines) && bohr.worst.lines >= 1 && bohr.worst.lines <= 7);
    assert.equal(judge(chapter, list, 'larmor').holds, false);
  });

  test('a photon between the lines breaks Bohr and holds Larmor', () => {
    const list = [...points(chapter, SEED), { n: 0, x: 500, y: 0.5, sigma: 0 }];
    assert.equal(judge(chapter, list, 'bohr').holds, false);
    const larmor = judge(chapter, list, 'larmor');
    assert.equal(larmor.holds, true);
    assert.equal(larmor.worst.between, 1);
  });
});

describe('chapter 4 curve', () => {
  test('Bohr curve has three points per line plus the two ends, x never decreasing', () => {
    const line = curve(chapter, 'bohr');
    assert.equal(line.length, 3 * 7 + 2);
    assert.ok(line.every((p, k) => k === 0 || p.x >= line[k - 1].x));
    assert.deepEqual(
      line.find((p) => p.x === nmOf(3) && p.y === 1),
      { x: nmOf(3), y: 1 },
    );
  });

  test('Larmor curve is the flat continuous band, other formulas have none', () => {
    assert.deepEqual(curve(chapter, 'larmor'), [
      { x: 380, y: 1 },
      { x: 700, y: 1 },
    ]);
    assert.deepEqual(curve(chapter, 'nope'), []);
  });
});
