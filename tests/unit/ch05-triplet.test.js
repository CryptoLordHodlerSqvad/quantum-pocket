import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { curve, halfLength, judge, lipHalfWidth, points } from '../../src/chapters/ch05.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch05.json');
const SEED = 7;

describe('chapter 5 triplet curve', () => {
  test('the lips end at the far side and the middle trace closes the outline', () => {
    const L = halfLength(chapter);
    const lips = curve(chapter, 'bohr');
    const triplet = curve(chapter, 'triplet');
    assert.equal(triplet.length, lips.length + 1);
    assert.deepEqual(triplet.slice(0, lips.length), lips);
    const before = triplet[triplet.length - 2];
    assert.equal(before.x, -L);
    assert.ok(Math.abs(before.y) <= 1e-12);
    assert.deepEqual(triplet[triplet.length - 1], { x: L, y: 0 });
  });
});

describe('chapter 5 triplet judgement', () => {
  test('nature puts no atom in the middle: triplet fails, Bohr holds', () => {
    const atoms = points(chapter, SEED);
    assert.equal(judge(chapter, atoms, 'triplet').holds, false);
    assert.equal(judge(chapter, atoms, 'bohr').holds, true);
    assert.equal(judge(chapter, atoms, 'classical').holds, false);
  });

  test('an atom at the centre holds the triplet and breaks Bohr', () => {
    const atoms = [{ x: 0, y: 0, up: false }, ...points(chapter, SEED)];
    assert.equal(judge(chapter, atoms, 'triplet').holds, true);
    assert.equal(judge(chapter, atoms, 'bohr').holds, false);
  });

  test('an atom between the lips but off centre holds classical, not triplet', () => {
    const atoms = [
      { x: 0, y: lipHalfWidth(chapter, 0) / 2, up: false },
      ...points(chapter, SEED),
    ];
    assert.equal(judge(chapter, atoms, 'triplet').holds, false);
    assert.equal(judge(chapter, atoms, 'classical').holds, true);
  });

  test('an unknown law throws a RangeError', () => {
    assert.throws(() => judge(chapter, points(chapter, SEED), 'larmor'), RangeError);
  });
});
