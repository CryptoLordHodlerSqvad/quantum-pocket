import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { atomOf, curve, judge, lawLines, plateLines, points } from '../../src/chapters/ch04.js';
import {
  HYDROGEN,
  linesInRange,
  reducedMassRatio,
  vacuumWavelengthNm,
} from '../../src/engine/hydrogen.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch04.json');
const SEED = 7;
const HELIUM_MASS = 7294.29954171;
const withExperiment = (experiment) => ({ ...chapter, experiment });

describe('chapter 4 hydrogen law lines', () => {
  const hydrogen = withExperiment({
    series: 2,
    plate: { min: 392, max: 405 },
    photons: 12,
  });

  test('Balmer law on hydrogen is the one engine line n = 7', () => {
    const lines = lawLines(hydrogen, 'balmer');
    assert.equal(lines.length, 1);
    assert.equal(lines[0].n, 7);
    assert.equal(lines[0].nm, vacuumWavelengthNm(7, 2, HYDROGEN));
  });

  test('points on the Balmer line make the Balmer law hold', () => {
    assert.equal(judge(hydrogen, points(hydrogen, SEED), 'balmer').holds, true);
  });
});

describe('chapter 4 helium ion laws', () => {
  const helium = withExperiment({
    series: 3,
    Z: 2,
    nucleusMass: HELIUM_MASS,
    plate: { min: 468.5, max: 468.9 },
    photons: 12,
  });
  const heliumAtom = { Z: 2, mu: reducedMassRatio(HELIUM_MASS) };

  test('the plate holds the helium line n = 4 to 3 with the ion mass', () => {
    const list = points(helium, SEED);
    assert.equal(list.length, 12);
    for (const p of list) {
      assert.equal(p.x, vacuumWavelengthNm(4, 3, heliumAtom));
    }
  });

  test('Bohr with the ion mass holds, the rigid nucleus does not', () => {
    const list = points(helium, SEED);
    assert.equal(judge(helium, list, 'bohr').holds, true);
    const rigid = judge(helium, list, 'rigid');
    assert.equal(rigid.holds, false);
    assert.equal(rigid.worst.between, 12);
  });

  test('the rigid law line is the Z = 2 line with mu = 1', () => {
    assert.equal(lawLines(helium, 'rigid')[0].nm, vacuumWavelengthNm(4, 3, { Z: 2, mu: 1 }));
  });

  test('the ion mass shifts the line by the reduced-mass ratio 4.00163', () => {
    const ratio = (4 * atomOf(helium.experiment).mu) / HYDROGEN.mu;
    assert.ok(Math.abs(ratio - 4.00163) <= 1e-5);
  });

  test('a wide plate gives a Bohr curve with a spike at the helium line', () => {
    const wide = withExperiment({ ...helium.experiment, plate: { min: 440, max: 500 } });
    assert.equal(judge(wide, points(wide, SEED), 'bohr').holds, true);
    const spike = vacuumWavelengthNm(4, 3, heliumAtom);
    assert.ok(curve(wide, 'bohr').some((p) => p.x === spike && p.y === 1));
  });
});

describe('chapter 4 real chapter unchanged', () => {
  test('plate lines are the hydrogen lines of the chapter', () => {
    assert.deepEqual(plateLines(chapter), linesInRange(2, 380, 700, HYDROGEN));
  });

  test('Bohr holds and Larmor does not on the chapter experiment', () => {
    const list = points(chapter, SEED);
    assert.equal(judge(chapter, list, 'bohr').holds, true);
    assert.equal(judge(chapter, list, 'larmor').holds, false);
  });
});
