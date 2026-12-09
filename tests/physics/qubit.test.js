import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as sv from '../../src/engine/statevector.js';
import { H } from '../../src/engine/complex.js';
import { AXIS, basisRotation, measureAt, passProbability } from '../../src/engine/qubit.js';
import { createStream } from '../../src/engine/rng.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const Q = golden.qubit;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;

const TOLERANCE = 1e-12;
const SEED = 6;
const PHOTONS = 20000;
const DEG_45 = Math.PI / 4;
const DEG_90 = Math.PI / 2;

const ket0 = () => sv.createState(1);
const polarized = (theta) => sv.applyGate(ket0(), basisRotation(theta), 0);

describe('Malus law', () => {
  test('0 deg, 45 deg, 90 deg: chained projections give golden P', () => {
    const p1 = passProbability(ket0(), 0, DEG_45);
    const p2 = passProbability(polarized(DEG_45), 0, DEG_90);
    assert.ok(Math.abs(p1 * p2 - Q.malus_three_polarizers.value) <= Q.malus_three_polarizers.tolerance.absolute);
  });

  test('0 deg then 90 deg: no light passes, golden P', () => {
    const p = passProbability(ket0(), 0, DEG_90);
    assert.ok(Math.abs(p - Q.malus_crossed.value) <= Q.malus_crossed.tolerance.absolute);
  });

  test('20000 photons through 0, 45, 90 deg: passing all three is 1/4 within sigma', () => {
    const stream = createStream(SEED, 'physics');
    const angles = [0, DEG_45, DEG_90];
    let passed = 0;
    for (let i = 0; i < PHOTONS; i += 1) {
      const draws = stream.event(i);
      const state = ket0();
      const allPass = angles.every((theta) => measureAt(state, 0, theta, draws.next()) === 1);
      passed += allPass ? 1 : 0;
    }
    const expected = PHOTONS * Q.malus_three_polarizers.value;
    expectWithinSigma(passed, expected, binomialSigma(PHOTONS, Q.malus_three_polarizers.value), SIGMA_LIMIT);
  });
});

describe('Stern-Gerlach x-z-x', () => {
  const plusX = () => sv.applyGate(ket0(), basisRotation(AXIS.x), 0);

  test('prepared +x, measured along z, then along x: P = golden for both z outcomes', () => {
    for (const u of [0.1, 0.9]) {
      const state = plusX();
      measureAt(state, 0, AXIS.z, u);
      const p = passProbability(state, 0, AXIS.x);
      assert.ok(Math.abs(p - Q.stern_gerlach_x_after_z.value) <= Q.stern_gerlach_x_after_z.tolerance.absolute);
    }
  });
});

describe('repeated measurement', () => {
  test('same angle gives the same outcome again and keeps norm 1', () => {
    const stream = createStream(SEED, 'physics');
    const state = sv.applyGate(ket0(), H, 0);
    const first = measureAt(state, 0, Math.PI / 8, stream.at(0));
    for (let k = 1; k <= 10; k += 1) {
      assert.equal(measureAt(state, 0, Math.PI / 8, stream.at(k)), first);
      assert.ok(Math.abs(sv.norm(state) - 1) <= TOLERANCE);
    }
  });
});
