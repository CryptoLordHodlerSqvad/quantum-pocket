import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as hydrogen from '../../src/engine/hydrogen.js';
import { ORBITAL_KIND, realHarmonic } from '../../src/engine/harmonics.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const { normalization: NORMALIZATION, orthogonality: ORTHOGONALITY, unsold_sum: UNSOLD } = golden.harmonics;

const COS_STEPS = 400;
const PHI_STEPS = 800;

/**
 * Integral of f(cosTheta, phi) over the unit sphere: Simpson weights on the 400 cosTheta
 * intervals (a midpoint rule misses 1e-6 on the norms), midpoints on the 800 phi cells.
 * @param {(c: number, phi: number) => number} f
 * @returns {number}
 */
function integrateSphere(f) {
  const dc = 2 / COS_STEPS;
  const dphi = (2 * Math.PI) / PHI_STEPS;
  let sum = 0;
  for (let i = 0; i <= COS_STEPS; i += 1) {
    const c = -1 + i * dc;
    const weight = (i === 0 || i === COS_STEPS ? 1 : i % 2 === 1 ? 4 : 2) * (dc / 3);
    let ring = 0;
    for (let j = 0; j < PHI_STEPS; j += 1) ring += f(c, (j + 0.5) * dphi);
    sum += weight * ring;
  }
  return sum * dphi;
}

describe('real orbital convention', () => {
  test('ORBITAL_KIND is real and re-exported by hydrogen', () => {
    assert.equal(ORBITAL_KIND, 'real');
    assert.equal(hydrogen.ORBITAL_KIND, 'real');
  });
});

describe('Unsöld sum rule', () => {
  const DIRECTIONS = [
    [0.3, 1.1],
    [-0.8, 4.0],
    [1, 0],
  ];
  for (const { l, value: expected } of UNSOLD.cases) {
    for (const [c, phi] of DIRECTIONS) {
      test(`sum of squares l=${l} at (${c}, ${phi})`, () => {
        let sum = 0;
        for (let m = -l; m <= l; m += 1) sum += realHarmonic(l, m, c, phi) ** 2;
        assert.ok(Math.abs(sum - expected) <= UNSOLD.tolerance.relative * expected, `${sum} vs ${expected}`);
      });
    }
  }
});

describe('harmonic normalization and orthogonality', () => {
  for (const [l, m] of [[1, 1], [1, -1], [2, -2], [2, 2], [3, 0], [3, 1]]) {
    test(`norm of Y_${l},${m}`, () => {
      const norm = integrateSphere((c, phi) => realHarmonic(l, m, c, phi) ** 2);
      assert.ok(Math.abs(norm - NORMALIZATION.value) <= NORMALIZATION.tolerance.absolute, `norm ${norm}`);
    });
  }

  for (const [[l, m], [l2, m2]] of [
    [[1, 1], [1, -1]],
    [[2, -2], [2, 2]],
    [[3, 0], [3, 1]],
  ]) {
    test(`orthogonality of (${l},${m}) and (${l2},${m2})`, () => {
      const overlap = integrateSphere((c, phi) => realHarmonic(l, m, c, phi) * realHarmonic(l2, m2, c, phi));
      assert.ok(Math.abs(overlap - ORTHOGONALITY.value) <= ORTHOGONALITY.tolerance.absolute, `overlap ${overlap}`);
    });
  }
});

describe('orbital signs', () => {
  test('2p_x is positive on +x', () => {
    assert.ok(hydrogen.psi(2, 1, 1, 1, 0, 0) > 0);
  });

  test('2p_y vanishes on the x axis of the y lobe', () => {
    assert.ok(Math.abs(hydrogen.psi(2, 1, 1, 0, 1, 0)) < 1e-15);
  });

  test('2p_y (m = -1) is positive on +y', () => {
    assert.ok(hydrogen.psi(2, 1, -1, 0, 1, 0) > 0);
  });

  test('2p_z is positive on +z', () => {
    assert.ok(hydrogen.psi(2, 1, 0, 0, 0, 1) > 0);
  });

  test('3d_xy is positive on the bisector x = y', () => {
    assert.ok(hydrogen.psi(3, 2, -2, 1, 1, 0) > 0);
  });

  test('3d_x2-y2 is positive on +x and negative on +y', () => {
    assert.ok(hydrogen.psi(3, 2, 2, 1, 0, 0) > 0);
    assert.ok(hydrogen.psi(3, 2, 2, 0, 1, 0) < 0);
  });
});

describe('orbital validation', () => {
  test('|m| > l throws RangeError', () => {
    assert.throws(() => hydrogen.psi(2, 1, 2, 1, 0, 0), RangeError);
  });
});
