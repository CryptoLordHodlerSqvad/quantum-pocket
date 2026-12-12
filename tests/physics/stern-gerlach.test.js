import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import {
  classicalBandDensity,
  classicalBandHits,
  classicalBandOffset,
  traceSeparation,
} from '../../src/engine/stern-gerlach.js';
import { ksPValue, ksStatistic } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH05_PATH = fileURLToPath(new URL('../../data/chapters/ch05.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch05 = JSON.parse(await readFile(CH05_PATH, 'utf8'));
const SG = golden.stern_gerlach;
const EXP = ch05.experiment;
const MM_PER_M = 1000;
const SEED = 1;
const HITS = 100000;
const SEPARATION_660_M = 1.4561956e-4;
const MIN_P = golden.thresholds.min_p_value.value;

/**
 * Asserts a float within a relative tolerance of the expected value.
 * @param {number} actual
 * @param {number} expected
 * @param {number} relative
 */
function assertRelative(actual, expected, relative) {
  const bound = relative * Math.abs(expected);
  assert.ok(Math.abs(actual - expected) <= bound, `${actual} vs ${expected} (bound ${bound})`);
}

/**
 * Separation in metres for a given speed, with the chapter 5 apparatus.
 * @param {number} speed in m/s
 * @returns {number} metres
 */
function separationAt(speed) {
  return traceSeparation({
    moment: EXP.bohrMagnetonJoulePerTesla,
    gradient: EXP.gradientTeslaPerCm * 100,
    length: EXP.magnetLengthCm / 100,
    mass: EXP.silverMassKg,
    speed,
  });
}

describe('trace separation', () => {
  for (const c of SG.trace_separation.cases) {
    test(`speed ${c.speed} m/s matches the golden value`, () => {
      assertRelative(separationAt(c.speed) * MM_PER_M, c.value, SG.trace_separation.tolerance.relative);
    });
  }

  test('at the chapter speed matches the 660 m/s case', () => {
    const golden660 = SG.trace_separation.cases.find((c) => c.speed === EXP.speedMetresPerSecond);
    assertRelative(
      separationAt(EXP.speedMetresPerSecond) * MM_PER_M,
      golden660.value,
      SG.trace_separation.tolerance.relative,
    );
  });
});

describe('classical band offset', () => {
  test('the lower edge at u = 0 is -s/2', () => {
    assertRelative(classicalBandOffset(0, SEPARATION_660_M), -SEPARATION_660_M / 2, 1e-12);
  });

  test('the centre at u = 0.5 is 0', () => {
    assert.equal(classicalBandOffset(0.5, SEPARATION_660_M), 0);
  });
});

describe('classical band density', () => {
  const separationMm = separationAt(EXP.speedMetresPerSecond) * MM_PER_M;

  test('at the centre matches the golden value per mm', () => {
    assertRelative(
      classicalBandDensity(0, separationMm),
      SG.band_density_660.value,
      SG.band_density_660.tolerance.relative,
    );
  });

  test('at the edges is 1/s', () => {
    assertRelative(classicalBandDensity(separationMm / 2, separationMm), 1 / separationMm, 1e-12);
    assertRelative(classicalBandDensity(-separationMm / 2, separationMm), 1 / separationMm, 1e-12);
  });

  test('outside the band is 0', () => {
    assert.equal(classicalBandDensity(0.51 * separationMm, separationMm), 0);
  });
});

describe('classical band hits', () => {
  const stream = createStream(SEED, 'physics');
  const half = SEPARATION_660_M / 2;
  const hits = classicalBandHits(stream, HITS, SEPARATION_660_M);

  test('every hit lies inside the band', () => {
    assert.ok(hits.every((z) => z >= -half && z <= half));
  });

  test('is uniform across the band (KS)', () => {
    const cdf = (z) => (z + half) / SEPARATION_660_M;
    assert.ok(ksPValue(ksStatistic(hits, cdf), HITS) > MIN_P);
  });

  test('the same seed gives the same hits', () => {
    const again = classicalBandHits(createStream(SEED, 'physics'), HITS, SEPARATION_660_M);
    assert.deepEqual(again, hits);
  });
});

describe('input validation', () => {
  test('bad speed, u, separation and count throw RangeError', () => {
    const stream = createStream(SEED, 'physics');
    assert.throws(() => traceSeparation({ moment: 1, gradient: 1, length: 1, mass: 1, speed: 0 }), RangeError);
    assert.throws(() => classicalBandOffset(1, SEPARATION_660_M), RangeError);
    assert.throws(() => classicalBandOffset(-0.1, SEPARATION_660_M), RangeError);
    assert.throws(() => classicalBandOffset(0.5, 0), RangeError);
    assert.throws(() => classicalBandHits(stream, -1, SEPARATION_660_M), RangeError);
    assert.throws(() => classicalBandHits(stream, 1.5, SEPARATION_660_M), RangeError);
  });
});
