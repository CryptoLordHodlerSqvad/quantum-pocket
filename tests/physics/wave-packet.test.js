import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as wp from '../../src/engine/wave-packet.js';
import { logGamma } from '../../src/engine/special-functions.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const CHAPTER_PATH = fileURLToPath(new URL('../../data/chapters/ch08.json', import.meta.url));
const [golden, chapter] = await Promise.all([
  readFile(GOLDEN_PATH, 'utf8').then((text) => JSON.parse(text)),
  readFile(CHAPTER_PATH, 'utf8').then((text) => JSON.parse(text)),
]);
const W = golden.wave_packet;

const PACKET = { n0: 100, sigma: 1.5, halfWidth: 8 };
const ANGLES = Array.from({ length: 24 }, (_, i) => ((-180 + 15 * i) * Math.PI) / 180);

/**
 * Asserts a float against a golden entry: its relative tolerance, scaled by `expected`.
 * @param {number} actual
 * @param {{ value: number, tolerance: { relative: number } }} entry
 */
function expectGolden(actual, entry) {
  const bound = entry.tolerance.relative * Math.abs(entry.value);
  assert.ok(Math.abs(actual - entry.value) <= bound, `${actual} vs ${entry.value} (bound ${bound})`);
}

describe('overlaps against golden values', () => {
  for (const c of W.hydrogen_circular_overlap.cases) {
    test(`hydrogen S(${c.n}, ${c.m})`, () => {
      expectGolden(wp.hydrogenCircularOverlap(c.n, c.m), { value: c.value, tolerance: W.hydrogen_circular_overlap.tolerance });
    });
  }

  for (const c of W.oscillator_circular_overlap.cases) {
    test(`oscillator S(${c.n}, ${c.m})`, () => {
      expectGolden(wp.oscillatorCircularOverlap(c.n, c.m), { value: c.value, tolerance: W.oscillator_circular_overlap.tolerance });
    });
  }

  test('S(n, n) = 1 and symmetry', () => {
    for (const n of [1, 2, 50, 100]) {
      assert.ok(Math.abs(wp.hydrogenCircularOverlap(n, n) - 1) <= 1e-12, `hydrogen n=${n}`);
      assert.ok(Math.abs(wp.oscillatorCircularOverlap(n, n) - 1) <= 1e-12, `oscillator n=${n}`);
    }
    assert.equal(wp.hydrogenCircularOverlap(3, 7), wp.hydrogenCircularOverlap(7, 3));
    assert.equal(wp.oscillatorCircularOverlap(3, 7), wp.oscillatorCircularOverlap(7, 3));
  });
});

describe('logGamma', () => {
  test('exact points', () => {
    assert.ok(Math.abs(logGamma(1)) <= 1e-14);
    assert.ok(Math.abs(logGamma(2)) <= 1e-14);
    assert.ok(Math.abs(logGamma(0.5) - Math.log(Math.sqrt(Math.PI))) <= 1e-14);
  });

  test('factorial of 100', () => {
    let logFactorial = 0;
    for (let k = 1; k <= 100; k += 1) logFactorial += Math.log(k);
    assert.ok(Math.abs(logGamma(101) - logFactorial) <= 1e-12 * logFactorial);
  });
});

describe('packet amplitudes', () => {
  test('golden packet: 17 levels from 92 to 108, normalised', () => {
    const levels = wp.packetAmplitudes(PACKET);
    assert.equal(levels.length, 17);
    assert.equal(levels[0].n, 92);
    assert.equal(levels[16].n, 108);
    const norm = levels.reduce((sum, { c }) => sum + c * c, 0);
    assert.ok(Math.abs(norm - 1) <= 1e-12);
  });
});

describe('angular density', () => {
  for (const c of W.hydrogen_angular_density.cases) {
    test(`hydrogen at turns ${c.turns}`, () => {
      expectGolden(wp.angularDensity('hydrogen', PACKET, c.turns, 0), { value: c.value, tolerance: W.hydrogen_angular_density.tolerance });
    });
  }

  for (const c of W.oscillator_angular_density.cases) {
    test(`oscillator at turns ${c.turns}`, () => {
      expectGolden(wp.angularDensity('oscillator', PACKET, c.turns, 0), { value: c.value, tolerance: W.oscillator_angular_density.tolerance });
    });
  }

  for (const system of wp.PACKET_SYSTEMS) {
    for (const turns of [0, 5]) {
      test(`${system} is normalised at turns ${turns}`, () => {
        const N = 360;
        let total = 0;
        for (let i = 0; i < N; i += 1) total += wp.angularDensity(system, PACKET, turns, (2 * Math.PI * i) / N);
        assert.ok(Math.abs((total * 2 * Math.PI) / N - 1) <= 1e-9);
      });
    }
  }

  test('oscillator packet stays compact', () => {
    for (const phi of ANGLES) {
      const drift = wp.angularDensity('oscillator', PACKET, 5, phi) - wp.angularDensity('oscillator', PACKET, 0, phi);
      assert.ok(Math.abs(drift) <= 1e-9, `phi=${phi}: drift ${drift}`);
    }
  });

  test('hydrogen packet spreads', () => {
    const peak = (turns) => Math.max(...ANGLES.map((phi) => wp.angularDensity('hydrogen', PACKET, turns, phi)));
    assert.ok(peak(5) < 0.3 * peak(0));
  });
});

describe('chapter 8 data', () => {
  const step = (id) => chapter.steps.find((s) => s.id === id);

  test('oscillator step carries the golden packet on the oscillator', () => {
    const packet = step('oscillator').experiment.packet;
    assert.equal(packet.system, 'oscillator');
    assert.equal(packet.n0, 100);
    assert.equal(packet.sigma, 1.5);
    assert.equal(packet.halfWidth, 8);
    assert.equal(packet.turns, 5);
  });

  test('lorentz step carries the golden packet on hydrogen', () => {
    const packet = step('lorentz').experiment.packet;
    assert.equal(packet.system, 'hydrogen');
    assert.equal(packet.n0, 100);
    assert.equal(packet.sigma, 1.5);
    assert.equal(packet.halfWidth, 8);
    assert.equal(packet.turns, 5);
  });
});

describe('input validation', () => {
  test('invalid arguments throw RangeError', () => {
    assert.throws(() => logGamma(0), RangeError);
    assert.throws(() => logGamma(NaN), RangeError);
    assert.throws(() => wp.hydrogenCircularOverlap(0, 1), RangeError);
    assert.throws(() => wp.oscillatorCircularOverlap(-1, 0), RangeError);
    assert.throws(() => wp.packetAmplitudes({ n0: 100, sigma: 1.5, halfWidth: 1.5 }), RangeError);
    assert.throws(() => wp.packetAmplitudes({ n0: 2, sigma: 1.5, halfWidth: 2 }), RangeError);
    assert.throws(() => wp.packetAmplitudes({ n0: 100, sigma: 0, halfWidth: 8 }), RangeError);
    assert.throws(() => wp.angularDensity('helium', PACKET, 0, 0), RangeError);
    assert.throws(() => wp.angularDensity('hydrogen', PACKET, -1, 0), RangeError);
    assert.throws(() => wp.angularDensity('hydrogen', PACKET, 0, NaN), RangeError);
  });
});
