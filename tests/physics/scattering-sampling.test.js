import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  collisionDiameter,
  deflectionsBetween,
  rutherfordAngle,
  rutherfordScale,
  thomsonAngle,
} from '../../src/engine/scattering.js';
import { createStream } from '../../src/engine/rng.js';
import { expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH03_PATH = fileURLToPath(new URL('../../data/chapters/ch03.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch03 = JSON.parse(await readFile(CH03_PATH, 'utf8'));
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;

const DEG = Math.PI / 180;
const SEED = 1;
const SAMPLES = 1000000;
const MIN_WINDOW_COUNT = 20;
const WINDOW_HALF = 0.02;
const RANGE_DEG = [4, 155];
const THOMSON_SAMPLES = 100000;
const THOMSON_LIMIT_DEG = 15;

const { experiment } = ch03;
const SCALE = rutherfordScale({
  atomsPerCm3: experiment.atomsPerCm3,
  thickness: experiment.thickness,
  collisionDiameter: collisionDiameter(experiment.alphaCharge, experiment.nuclearCharge, experiment.energyMeV),
});

function windowBounds(thetaDeg) {
  return { lo: (1 - WINDOW_HALF) * thetaDeg * DEG, hi: (1 + WINDOW_HALF) * thetaDeg * DEG };
}

function windowCount(angles, thetaDeg) {
  const { lo, hi } = windowBounds(thetaDeg);
  return angles.filter((a) => a >= lo && a <= hi).length;
}

function windowX(count, thetaDeg) {
  const { lo, hi } = windowBounds(thetaDeg);
  const solidAngle = 2 * Math.PI * (Math.cos(lo) - Math.cos(hi));
  return (count / solidAngle) * Math.sin((thetaDeg * DEG) / 2) ** 4;
}

describe('Rutherford and Thomson sampling', () => {
  test('rutherfordAngle at u = scale is PI/2; at u = 1 it is under 1 degree for the chapter 3 foil', () => {
    const quarter = rutherfordAngle(SCALE, SCALE);
    assert.ok(Math.abs(quarter - Math.PI / 2) <= 1e-12 * (Math.PI / 2));
    assert.ok(rutherfordAngle(1, SCALE) < DEG);
  });

  test('same seed gives the same deflections, all inside [min, max]', () => {
    const min = RANGE_DEG[0] * DEG;
    const max = RANGE_DEG[1] * DEG;
    const first = deflectionsBetween(createStream(SEED, 'physics'), 10000, min, max, SCALE);
    const again = deflectionsBetween(createStream(SEED, 'physics'), 10000, min, max, SCALE);
    assert.deepEqual(first, again);
    for (const angle of first) assert.ok(angle >= min && angle <= max);
  });

  test('N sin^4(theta/2) is constant across the 14 chapter 3 angles within sigma', () => {
    const angles = deflectionsBetween(
      createStream(SEED, 'physics'),
      SAMPLES,
      RANGE_DEG[0] * DEG,
      RANGE_DEG[1] * DEG,
      SCALE,
    );
    const points = experiment.angles.map((thetaDeg) => {
      const count = windowCount(angles, thetaDeg);
      assert.ok(count > MIN_WINDOW_COUNT, `window at ${thetaDeg} deg has ${count} counts`);
      const x = windowX(count, thetaDeg);
      return { x, sigma: x / Math.sqrt(count) };
    });
    const weight = points.reduce((sum, p) => sum + 1 / p.sigma ** 2, 0);
    const mean = points.reduce((sum, p) => sum + p.x / p.sigma ** 2, 0) / weight;
    for (const p of points) expectWithinSigma(p.x, mean, p.sigma, SIGMA_LIMIT);
  });

  test('Thomson compound deflections stay below 15 degrees', () => {
    const stream = createStream(SEED, 'physics');
    const width = experiment.multipleWidth * DEG;
    for (let i = 0; i < THOMSON_SAMPLES; i += 1) {
      assert.ok(thomsonAngle(stream.at(i), width) < THOMSON_LIMIT_DEG * DEG);
    }
  });

  test('RangeError for u = 0 in rutherfordAngle, u = 1 in thomsonAngle, count -1, minAngle >= maxAngle', () => {
    const stream = createStream(SEED, 'physics');
    assert.throws(() => rutherfordAngle(0, SCALE), RangeError);
    assert.throws(() => thomsonAngle(1, experiment.multipleWidth * DEG), RangeError);
    assert.throws(() => deflectionsBetween(stream, -1, DEG, 2 * DEG, SCALE), RangeError);
    assert.throws(() => deflectionsBetween(stream, 1, 2 * DEG, DEG, SCALE), RangeError);
  });
});
