import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { bellPair, correlation, jointProbabilities } from '../../src/engine/qubit2.js';
import { chshS } from '../../src/engine/bell.js';
import { freedmanDelta, singleChannelPassBoth, twoChannelContrast } from '../../src/engine/polarizers.js';

const readJson = async (path) => JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));
const golden = await readJson('./golden.json');
const ch10 = await readJson('../../data/chapters/ch10.json');
const B = golden.bell;

const DEG = Math.PI / 180;
const ANGLES = Object.fromEntries(Object.entries(ch10.experiment.angles).map(([k, v]) => [k, v * DEG]));
const TOLERANCE = 1e-12;
const IDEAL = { parallel: 1, perpendicular: 0 };
const FIRST = { parallel: 0.97, perpendicular: 0.038 };
const SECOND = { parallel: 0.96, perpendicular: 0.037 };

function passBothAt(phiDeg, first = FIRST, second = SECOND, visibility = 0.99) {
  return singleChannelPassBoth(visibility * correlation(bellPair(), 0, phiDeg * DEG), first, second);
}

describe('single-channel polarizers against Freedman and Clauser', () => {
  test('pass-both ratios at 22.5 and 67.5 deg match golden', () => {
    for (const c of B.single_channel_pass_both.cases) {
      assert.ok(Math.abs(passBothAt(c.angleDeg) - c.value) <= B.single_channel_pass_both.tolerance.absolute);
    }
  });

  test('freedman delta of the two ratios matches golden and is above 0', () => {
    const [near, far] = B.single_channel_pass_both.cases.map((c) => passBothAt(c.angleDeg));
    const delta = freedmanDelta(near, far);
    assert.ok(Math.abs(delta - B.freedman_delta.value) <= B.freedman_delta.tolerance.absolute);
    assert.ok(delta > 0);
  });

  test('ideal polarizers reproduce the joint probability that both pass', () => {
    for (const phiDeg of [0, 22.5, 45, 67.5, 90]) {
      const phi = phiDeg * DEG;
      const both = jointProbabilities(bellPair(), 0, phi).passPass;
      assert.ok(Math.abs(singleChannelPassBoth(correlation(bellPair(), 0, phi), IDEAL, IDEAL) - both) <= TOLERANCE);
    }
  });

  test('zero correlation gives the product of the two single-side shares', () => {
    const expected = ((FIRST.parallel + FIRST.perpendicular) / 2) * ((SECOND.parallel + SECOND.perpendicular) / 2);
    assert.ok(Math.abs(singleChannelPassBoth(0, FIRST, SECOND) - expected) <= TOLERANCE);
  });

  test('ideal polarizers: delta is at most 0 for V = 0, 0.5, 0.7071 and above 0 for V = 0.75, 1', () => {
    const delta = (V) => {
      const near = singleChannelPassBoth(V * Math.cos(2 * 22.5 * DEG), IDEAL, IDEAL);
      const far = singleChannelPassBoth(V * Math.cos(2 * 67.5 * DEG), IDEAL, IDEAL);
      return freedmanDelta(near, far);
    };
    for (const V of [0, 0.5, 0.7071]) assert.ok(delta(V) <= TOLERANCE);
    for (const V of [0.75, 1]) assert.ok(delta(V) > 0);
  });
});

describe('two-channel polarizers against Aspect, Grangier and Roger', () => {
  test('CHSH with real polarizers matches golden and lies between 2 and the ideal S', () => {
    const s = 0.984
      * twoChannelContrast({ parallel: 0.95, perpendicular: 0.007 })
      * twoChannelContrast({ parallel: 0.93, perpendicular: 0.007 })
      * chshS(bellPair(), ANGLES);
    assert.ok(Math.abs(s - B.chsh_real_polarizers.value) <= B.chsh_real_polarizers.tolerance.absolute);
    assert.ok(s > 2 && s < B.chsh_ideal.value);
  });
});

describe('input errors', () => {
  test('RangeError for a polarizer outside [0, 1] or not finite', () => {
    assert.throws(() => singleChannelPassBoth(0, { parallel: 1.2, perpendicular: -0.1 }, SECOND), RangeError);
    assert.throws(() => singleChannelPassBoth(0, { parallel: NaN, perpendicular: 0 }, SECOND), RangeError);
  });

  test('RangeError for a correlation outside [-1, 1] or not finite', () => {
    assert.throws(() => singleChannelPassBoth(1.5, FIRST, SECOND), RangeError);
    assert.throws(() => singleChannelPassBoth(NaN, FIRST, SECOND), RangeError);
  });

  test('RangeError for a two-channel polarizer that passes nothing', () => {
    assert.throws(() => twoChannelContrast({ parallel: 0, perpendicular: 0 }), RangeError);
  });

  test('RangeError for a non-finite ratio in freedmanDelta', () => {
    assert.throws(() => freedmanDelta(NaN, 0), RangeError);
  });
});
