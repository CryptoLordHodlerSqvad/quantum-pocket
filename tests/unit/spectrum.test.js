import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { challengeDone, colourAt, peakFactor, spectrum } from '../../src/chapters/spectrum.js';
import { peakWavelength } from '../../src/engine/radiation.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch01.json');
const { rows } = await readJson('../../data/physics/blackbody-colors.json');
const challenges = Object.fromEntries(chapter.explore.challenges.map((c) => [c.id, c]));
const TEMPERATURES = [1000, 3000, 6000];

describe('normalised spectrum', () => {
  for (const T of TEMPERATURES) {
    test(`Planck peaks at 1 near the Wien wavelength for ${T} K`, () => {
      const { lambdas, planck } = spectrum(T);
      const max = Math.max(...planck);
      const at = planck.indexOf(max);
      const step = lambdas[1] - lambdas[0];
      assert.ok(Math.abs(max - 1) <= 0.01, `max ${max}`);
      assert.ok(max <= 1 + 1e-12, `max ${max}`);
      assert.ok(Math.abs(lambdas[at] - peakWavelength(T)) <= step, `peak at ${lambdas[at]}`);
    });
  }

  test('Rayleigh-Jeans is never below Planck', () => {
    const { planck, rayleighJeans } = spectrum(3000);
    planck.forEach((p, i) => assert.ok(rayleighJeans[i] >= p, `index ${i}`));
  });

  test('Rayleigh-Jeans at 1000 K is wholly above 1.1', () => {
    const { rayleighJeans } = spectrum(1000);
    assert.ok(Math.min(...rayleighJeans) > 1.1, `min ${Math.min(...rayleighJeans)}`);
  });
});

describe('peak factor', () => {
  test('(6000 / 1000)^5 is 7776', () => {
    assert.ok(Math.abs(peakFactor(6000, 1000) - 7776) <= 1e-9);
  });
});

describe('challenges of chapter 1', () => {
  test('micron challenge needs 2900 K, not 2800 K', () => {
    assert.equal(challengeDone(challenges.micron, 2800), false);
    assert.equal(challengeDone(challenges.micron, 2900), true);
  });

  test('visible challenge needs 4200 K, not 4100 K', () => {
    assert.equal(challengeDone(challenges.visible, 4100), false);
    assert.equal(challengeDone(challenges.visible, 4200), true);
  });

  test('sun challenge accepts 5700 and 5800 K only within 100 K', () => {
    assert.equal(challengeDone(challenges.sun, 5700), true);
    assert.equal(challengeDone(challenges.sun, 5800), true);
    assert.equal(challengeDone(challenges.sun, 5600), false);
    assert.equal(challengeDone(challenges.sun, 5900), false);
  });

  test('unknown challenge type throws RangeError', () => {
    assert.throws(() => challengeDone({ type: 'x' }, 1000), RangeError);
  });
});

describe('black-body colour', () => {
  test('ends of the table give the end colours', () => {
    assert.equal(colourAt(1000, rows), '#ff3800');
    assert.equal(colourAt(500, rows), '#ff3800');
    assert.equal(colourAt(9000, rows), '#fff9fd');
  });

  test('exact row temperature gives the row colour', () => {
    assert.equal(colourAt(4000, rows), '#ffd1a3');
  });

  test('between rows the red stays full and green lies between the rows', () => {
    const hex = colourAt(1250, rows);
    const green = parseInt(hex.slice(3, 5), 16);
    assert.equal(hex.slice(1, 3), 'ff');
    assert.ok(green > 0x38 && green < 0x6d, `green ${green.toString(16)}`);
  });
});
