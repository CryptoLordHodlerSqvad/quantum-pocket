import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as hydrogen from '../../src/engine/hydrogen.js';
import { PROTON_ELECTRON_MASS_RATIO } from '../../src/engine/constants.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const H = golden.hydrogen;

const SIMPSON_STEP = 0.0005;
const MU = hydrogen.reducedMassRatio(PROTON_ELECTRON_MASS_RATIO);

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

describe('energies', () => {
  test('ground energy, infinite nuclear mass', () => {
    expectGolden(hydrogen.energyEv(1), H.ground_energy_infinite_mass);
  });

  test('ground energy, reduced mass', () => {
    expectGolden(hydrogen.energyEv(1, { mu: MU }), H.ground_energy_reduced_mass);
  });

  for (const c of H.energy_scaling.cases) {
    test(`energy Z=${c.Z} n=${c.n}`, () => {
      expectGolden(hydrogen.energyEv(c.n, { Z: c.Z }), H.energy_scaling, c.value);
    });
  }
});

describe('Balmer lines with reduced mass', () => {
  for (const c of H.balmer_vacuum_reduced_mass.cases) {
    test(`H-alpha series n=${c.n} to 2`, () => {
      expectGolden(hydrogen.vacuumWavelengthNm(c.n, 2, { mu: MU }), H.balmer_vacuum_reduced_mass, c.value);
    });
  }

  test('series limit', () => {
    const limit = hydrogen.vacuumWavelengthNm(Infinity, 2, { mu: MU });
    expectGolden(limit, H.balmer_limit_vacuum_reduced_mass);
  });
});

describe('radial nodes', () => {
  for (const c of H.radial_nodes.cases) {
    test(`n=${c.n} l=${c.l} has ${c.value} nodes`, () => {
      assert.equal(hydrogen.radialNodes(c.n, c.l).length, c.value);
    });
  }

  test('2s node, infinite nuclear mass', () => {
    const node = hydrogen.radialNodes(2, 0)[0] * hydrogen.lengthUnitPm();
    expectGolden(node, H.node_2s_infinite_mass);
  });

  test('2s node, reduced mass', () => {
    const node = hydrogen.radialNodes(2, 0)[0] * hydrogen.lengthUnitPm({ mu: MU });
    expectGolden(node, H.node_2s_reduced_mass);
  });
});

describe('radial integrals', () => {
  const NORMALIZED = [
    [1, 0],
    [2, 0],
    [2, 1],
    [3, 2],
    [4, 1],
  ];
  for (const [n, l] of NORMALIZED) {
    test(`normalization n=${n} l=${l}`, () => {
      const length = 40 * n * n;
      const integral = simpson((r) => hydrogen.radial(n, l, r) ** 2 * r * r, 0, length, stepsFor(length));
      expectGolden(integral, H.radial_normalization);
    });
  }

  for (const c of H.mean_radius_infinite_mass.cases) {
    test(`mean radius n=${c.n} l=${c.l}`, () => {
      const length = 40 * c.n * c.n;
      const mean = simpson((r) => hydrogen.radial(c.n, c.l, r) ** 2 * r ** 3, 0, length, stepsFor(length));
      expectGolden(mean * hydrogen.lengthUnitPm(), H.mean_radius_infinite_mass, c.value);
    });
  }

  test('probability beyond a0 in 1s', () => {
    const inside = simpson((r) => hydrogen.radial(1, 0, r) ** 2 * r * r, 0, 1, stepsFor(1));
    expectGolden(1 - inside, H.ground_probability_beyond_a0);
  });

  test('most probable radius in 1s', () => {
    const density = (r) => r * r * hydrogen.radial(1, 0, r) ** 2;
    const r0 = H.most_probable_radius_1s.value / hydrogen.lengthUnitPm();
    const peak = density(r0);
    assert.ok(peak > density(r0 * (1 - 1e-6)), 'below the peak on the left');
    assert.ok(peak > density(r0 * (1 + 1e-6)), 'below the peak on the right');
    assert.ok(peak > density(0.9 * r0), 'below the peak at 0.9 r0');
    assert.ok(peak > density(1.1 * r0), 'below the peak at 1.1 r0');
  });
});

describe('positronium and charged ions', () => {
  test('positronium ground energy, mu = 1/2', () => {
    expectGolden(hydrogen.energyEv(1, { mu: 0.5 }), H.positronium_ground_energy);
  });

  for (const c of H.length_scaling.cases) {
    test(`length unit Z=${c.Z}`, () => {
      expectGolden(hydrogen.lengthUnitPm({ Z: c.Z }), H.length_scaling, c.value);
    });
  }
});

describe('input validation', () => {
  test('invalid quantum numbers throw RangeError', () => {
    assert.throws(() => hydrogen.radial(0, 0, 1), RangeError);
    assert.throws(() => hydrogen.radial(2, 2, 1), RangeError);
    assert.throws(() => hydrogen.radial(1.5, 0, 1), RangeError);
  });
});
