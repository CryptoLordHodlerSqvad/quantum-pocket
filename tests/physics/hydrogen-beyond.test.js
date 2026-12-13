import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as hydrogen from '../../src/engine/hydrogen.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const H = golden.hydrogen;

const SIMPSON_STEP = 0.0005;

/**
 * Asserts a float against a golden entry: its tolerance, and `expected` when given.
 * @param {number} actual
 * @param {{ value: number, tolerance: object }} entry
 * @param {number} [expected]
 */
function expectGolden(actual, entry, expected = entry.value) {
  const { relative, absolute } = entry.tolerance;
  const bound = relative !== undefined ? relative * Math.abs(expected) : absolute;
  assert.ok(Math.abs(actual - expected) <= bound, `${actual} vs ${expected} (bound ${bound})`);
}

/**
 * Composite Simpson rule on [a, b] with an even number of intervals.
 * @param {(x: number) => number} f
 * @param {number} a
 * @param {number} b
 * @param {number} steps even
 * @returns {number}
 */
function simpson(f, a, b, steps) {
  const h = (b - a) / steps;
  let sum = f(a) + f(b);
  for (let i = 1; i < steps; i += 1) sum += (i % 2 === 1 ? 4 : 2) * f(a + i * h);
  return (sum * h) / 3;
}

function stepsFor(length) {
  return Math.round(length / SIMPSON_STEP);
}

describe('ground-state probability beyond a radius', () => {
  test('beyond a0 equals the golden value', () => {
    expectGolden(hydrogen.groundProbabilityBeyond(1), H.ground_probability_beyond_a0);
  });

  test('beyond 53 pm with reduced mass equals the golden value and rounds to 68 of 100', () => {
    const x = 53 / hydrogen.lengthUnitPm(hydrogen.HYDROGEN);
    const value = hydrogen.groundProbabilityBeyond(x);
    expectGolden(value, H.ground_probability_beyond_53pm_reduced_mass);
    assert.equal(Math.round(100 * value), 68);
  });

  test('is 1 at the nucleus and falls strictly with the radius', () => {
    assert.ok(Math.abs(hydrogen.groundProbabilityBeyond(0) - 1) <= 1e-15);
    const values = [0.5, 1, 2, 4].map(hydrogen.groundProbabilityBeyond);
    for (let i = 1; i < values.length; i += 1) assert.ok(values[i] < values[i - 1]);
  });

  test('equals one minus the integrated 1s density inside x = 2', () => {
    const inside = simpson((r) => hydrogen.radial(1, 0, r) ** 2 * r * r, 0, 2, stepsFor(2));
    assert.ok(Math.abs(hydrogen.groundProbabilityBeyond(2) - (1 - inside)) <= 1e-9);
  });

  test('the 2s density integrated up to its node matches the golden value', () => {
    const inside = simpson((r) => hydrogen.radial(2, 0, r) ** 2 * r * r, 0, 2, stepsFor(2));
    assert.ok(Math.abs(inside - H.inside_node_2s.value) <= 1e-9);
  });

  for (const bad of [-1, NaN, Infinity]) {
    test(`rejects x = ${bad} with a RangeError`, () => {
      assert.throws(() => hydrogen.groundProbabilityBeyond(bad), RangeError);
    });
  }
});
