import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { plateGrains, plateProbabilities, plateVisibility } from '../../src/engine/feeble-light.js';
import { createStream } from '../../src/engine/rng.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.interferometer;

const POSITIONS = 48;
const PER_FRINGE = 24;
const GRAINS = 1920;
const SEEDS = 200;
const SEED_RANGE = Array.from({ length: SEEDS }, (_, i) => i + 1);
const TOLERANCE = 1e-12;

function visibilityOf(seed, visibility) {
  return plateVisibility(plateGrains(visibility, POSITIONS, PER_FRINGE, GRAINS, createStream(seed, 'physics')), PER_FRINGE);
}

function meanOver(visibility) {
  return SEED_RANGE.reduce((sum, seed) => sum + visibilityOf(seed, visibility).V, 0) / SEEDS;
}

describe('plate probabilities', () => {
  test('golden landing probabilities match within the absolute tolerance', () => {
    for (const c of G.plate_probability.cases) {
      const p = plateProbabilities(c.visibility, POSITIONS, PER_FRINGE)[c.position];
      assert.ok(Math.abs(p - c.value) <= G.plate_probability.tolerance.absolute);
    }
  });

  test('probabilities sum to 1 at every visibility', () => {
    for (const visibility of [0, 0.5, 1]) {
      const sum = plateProbabilities(visibility, POSITIONS, PER_FRINGE).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - 1) <= TOLERANCE);
    }
  });
});

describe('plate visibility', () => {
  test('counts with V = 1 give the golden error sqrt(1/1920)', () => {
    const counts = new Array(POSITIONS).fill(0);
    counts[0] = GRAINS / 2;
    counts[6] = GRAINS / 2;
    const { V, error } = plateVisibility(counts, PER_FRINGE);
    assert.ok(Math.abs(V - 1) <= TOLERANCE);
    const expected = G.plate_visibility_error.value;
    assert.ok(Math.abs(error - expected) / expected <= G.plate_visibility_error.tolerance.relative);
  });
});

describe('plate grains', () => {
  test('1920 grains are all placed', () => {
    const counts = plateGrains(1, POSITIONS, PER_FRINGE, GRAINS, createStream(1, 'physics'));
    assert.equal(counts.reduce((a, b) => a + b, 0), GRAINS);
  });

  test('visibility 1: every seed gives V within 5 errors of 1, mean V within 4 standard errors of 1', () => {
    const error = G.plate_visibility_error.value;
    for (const seed of SEED_RANGE) {
      const { V, error: e } = visibilityOf(seed, 1);
      assert.ok(Math.abs(V - 1) <= 5 * e, `seed ${seed}: V ${V}`);
    }
    assert.ok(Math.abs(meanOver(1) - 1) <= (4 * error) / Math.sqrt(SEEDS));
  });

  test('visibility 0.5: mean V within 4 standard errors of 0.5', () => {
    const sigma = Math.sqrt((2 - 0.25) / GRAINS) / Math.sqrt(SEEDS);
    assert.ok(Math.abs(meanOver(0.5) - 0.5) <= 4 * sigma);
  });

  test('same seed gives the same counts', () => {
    const run = () => plateGrains(0.5, POSITIONS, PER_FRINGE, GRAINS, createStream(7, 'physics'));
    assert.deepEqual(run(), run());
  });

  test('zero grains give all-zero counts and V null', () => {
    const counts = plateGrains(1, POSITIONS, PER_FRINGE, 0, createStream(1, 'physics'));
    assert.deepEqual(counts, new Array(POSITIONS).fill(0));
    assert.deepEqual(plateVisibility(counts, PER_FRINGE), { V: null, error: null });
  });
});

describe('plate input errors', () => {
  test('RangeError for visibility outside [0, 1] or NaN', () => {
    for (const visibility of [-0.1, 1.1, NaN]) {
      assert.throws(() => plateProbabilities(visibility, POSITIONS, PER_FRINGE), RangeError);
    }
  });

  test('RangeError for positions that are not a multiple of perFringe, or perFringe below 3', () => {
    assert.throws(() => plateProbabilities(1, 50, PER_FRINGE), RangeError);
    assert.throws(() => plateProbabilities(1, POSITIONS, 2), RangeError);
  });

  test('RangeError for negative or fractional grains', () => {
    const stream = createStream(1, 'physics');
    assert.throws(() => plateGrains(1, POSITIONS, PER_FRINGE, -1, stream), RangeError);
    assert.throws(() => plateGrains(1, POSITIONS, PER_FRINGE, 1.5, stream), RangeError);
  });
});
