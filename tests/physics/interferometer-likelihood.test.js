import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { distinguishability, likelihood, visibility } from '../../src/engine/interferometer.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CH11_PATH = fileURLToPath(new URL('../../data/chapters/ch11.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const ch11 = JSON.parse(await readFile(CH11_PATH, 'utf8'));
const G = golden.interferometer;

const TOLERANCE = 1e-12;
const DEG = Math.PI / 180;
const DUALITY_MARKERS = [0, 15, 45, 75, 90];

describe('guessing likelihood L = (1 + D) / 2', () => {
  test('likelihood matches every golden case', () => {
    for (const { markerDeg, value } of G.likelihood.cases) {
      assert.ok(Math.abs(likelihood(markerDeg * DEG) - value) <= G.likelihood.tolerance.absolute);
    }
  });

  test('likelihood equals (1 + D) / 2, lies in [0.5, 1], and satisfies the duality sum', () => {
    for (const markerDeg of DUALITY_MARKERS) {
      const marker = markerDeg * DEG;
      const l = likelihood(marker);
      assert.ok(Math.abs(l - (1 + distinguishability(marker)) / 2) <= TOLERANCE);
      assert.ok(l >= 0.5 && l <= 1);
      const k = 2 * l - 1;
      const v = visibility(marker);
      assert.ok(Math.abs(k * k + v * v - G.duality_sum.value) <= G.duality_sum.tolerance.absolute);
    }
  });

  test('likelihood matches the three-in-four challenge guess of chapter 11', () => {
    const challenge = ch11.explore.challenges.find((c) => c.id === 'three-in-four');
    assert.ok(Math.abs(likelihood(challenge.phiDeg * DEG) - challenge.guess) <= TOLERANCE);
  });

  test('likelihood rejects a NaN marker with a RangeError', () => {
    assert.throws(() => likelihood(Number.NaN), RangeError);
  });
});
