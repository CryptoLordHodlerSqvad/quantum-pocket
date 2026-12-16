import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { kind, points } from '../../src/chapters/ch08.js';
import { packetAngles } from '../../src/chapters/ch08-steps.js';
import { runStep } from '../../src/chapters/steps.js';
import { HYDROGEN, vacuumWavelengthNm } from '../../src/engine/hydrogen.js';
import { angularDensity } from '../../src/engine/wave-packet.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch08.json');
const stepById = (id) => chapter.steps.find((step) => step.id === id);
const levels = stepById('levels');
const oscillator = stepById('oscillator');
const lorentz = stepById('lorentz');
const RED_LINE_NM = vacuumWavelengthNm(3, 2, HYDROGEN);

const near = (actual, expected, relative) =>
  assert.ok(
    Math.abs(actual - expected) <= relative * Math.abs(expected),
    `expected ${actual} to be within ${relative} relative of ${expected}`,
  );

describe('chapter 8 plate step (Schrödinger levels)', () => {
  test('the bohr law holds for seeds 1 to 5 with 12 points on the red line', () => {
    for (let seed = 1; seed <= 5; seed += 1) {
      const run = runStep(chapter, levels, seed);
      assert.equal(run.holds, true, `seed ${seed}`);
      assert.equal(run.points.length, 12);
      for (const p of run.points) near(p.x, RED_LINE_NM, 1e-6);
      assert.ok(run.curve.length > 0);
    }
  });
});

describe('chapter 8 packet steps', () => {
  test('the oscillator packet is compact: share 1 and 24 points at 15 degree steps', () => {
    const run = runStep(chapter, oscillator, 1);
    assert.equal(run.holds, true);
    near(run.worst.share, 1, 1e-9);
    assert.equal(run.points.length, 24);
    assert.deepEqual(
      run.points.map((p) => p.x),
      Array.from({ length: 24 }, (_, i) => -180 + 15 * i),
    );
  });

  test('the hydrogen packet spreads: lorentz does not hold, share below 0.3', () => {
    const run = runStep(chapter, lorentz, 1);
    assert.equal(run.holds, false);
    assert.ok(run.worst.share < 0.3);
  });

  test('the lorentz curve at 0 degrees is the density of the start angle', () => {
    const run = runStep(chapter, lorentz, 1);
    const at0 = run.curve.find((p) => p.x === 0);
    near(at0.y, angularDensity('hydrogen', lorentz.experiment.packet, 0, 0), 1e-12);
  });

  test('a non-compact law never holds and draws no curve', () => {
    const run = runStep(chapter, oscillator, 1, null, 'ring');
    assert.equal(run.holds, false);
    assert.deepEqual(run.curve, []);
  });

  test('the packet angles start at -180 and include 0', () => {
    const angles = packetAngles(oscillator.experiment);
    assert.equal(angles[0], -180);
    assert.ok(angles.includes(0));
  });
});

describe('chapter 8 bench is unchanged', () => {
  test('the kind points equal the named points, and the domain is 0 to 400 pm', () => {
    assert.deepEqual(kind.points(chapter, 7), points(chapter, 7));
    assert.deepEqual(kind.domain(chapter), [0, 400]);
  });
});
