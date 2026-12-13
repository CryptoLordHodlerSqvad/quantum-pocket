import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  DEG,
  estimateAt,
  idealVisibility,
  photonTotal,
  runPhotons,
  stepCounts,
  stepPhase,
  stepX,
  totals,
  visibilityEstimate,
} from '../../src/chapters/ch11-photons.js';
import { createCounts, detectPhotons, visibility } from '../../src/engine/interferometer.js';
import { createStream } from '../../src/engine/rng.js';

const GOLDEN_PATH = fileURLToPath(new URL('../physics/golden.json', import.meta.url));
const CH11_PATH = fileURLToPath(new URL('../../data/chapters/ch11.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const chapter = JSON.parse(await readFile(CH11_PATH, 'utf8'));
const { run, phiDeg } = chapter.experiment;
const SEED = 7;
const TOLERANCE = 1e-12;
const SIGMA_LIMIT = golden.thresholds.sigma_limit.value;
const VISIBILITY_CASE = golden.interferometer.visibility.cases.find((c) => c.markerDeg === 45);
const VISIBILITY_TOLERANCE = golden.interferometer.visibility.tolerance.absolute;

describe('photons and steps', () => {
  test('photonTotal is 1920', () => {
    assert.equal(photonTotal(chapter), 1920);
  });

  test('runPhotons gives frozen photons, step by floor(i / 40), detector 1 or 2', () => {
    const photons = runPhotons(chapter, SEED);
    assert.equal(photons.length, 1920);
    assert.ok(Object.isFrozen(photons));
    photons.forEach((photon, i) => {
      assert.ok(Object.isFrozen(photon));
      assert.equal(photon.step, Math.floor(i / 40));
      assert.ok(photon.detector === 1 || photon.detector === 2);
    });
  });

  test('runPhotons is repeatable for a seed and differs for another', () => {
    assert.deepEqual(runPhotons(chapter, SEED), runPhotons(chapter, SEED));
    assert.notDeepEqual(runPhotons(chapter, SEED), runPhotons(chapter, 8));
  });

  test('runPhotons matches the engine loop step by step', () => {
    const counts = createCounts();
    const stream = createStream(SEED, 'physics');
    const expected = [];
    for (let k = 0; k < run.steps; k += 1) {
      const before = { d1: counts.d1, d2: counts.d2 };
      detectPhotons(counts, stepPhase(chapter, k), phiDeg * DEG, run.photonsPerStep, stream);
      expected.push({ step: k, d1: counts.d1 - before.d1, d2: counts.d2 - before.d2 });
    }
    const steps = stepCounts(chapter, runPhotons(chapter, SEED));
    assert.deepEqual(
      steps.map(({ step, d1, d2 }) => ({ step, d1, d2 })),
      expected,
    );
  });

  test('stepCounts covers the steps reached by the first photons', () => {
    const photons = runPhotons(chapter, SEED);
    assert.deepEqual(stepCounts(chapter, photons, 0), []);
    const one = stepCounts(chapter, photons, 1);
    assert.equal(one.length, 1);
    assert.equal(one[0].d1 + one[0].d2, 1);
    const forty = stepCounts(chapter, photons, 41);
    assert.equal(forty.length, 2);
    assert.equal(forty[1].d1 + forty[1].d2, 1);
    const all = stepCounts(chapter, photons);
    assert.equal(all.length, 48);
    assert.ok(Object.isFrozen(all));
    all.forEach((s, k) => {
      assert.equal(s.step, k);
      assert.equal(s.x, k / 24);
      assert.equal(s.d1 + s.d2, 40);
    });
  });

  test('totals sum to the photons and equal the steps', () => {
    const photons = runPhotons(chapter, SEED);
    const sum = totals(photons);
    assert.equal(sum.d1 + sum.d2, 1920);
    const steps = stepCounts(chapter, photons);
    assert.equal(sum.d1, steps.reduce((a, s) => a + s.d1, 0));
    assert.equal(sum.d2, steps.reduce((a, s) => a + s.d2, 0));
    assert.ok(Object.isFrozen(sum));
  });
});

describe('visibility estimate', () => {
  test('perfect fringes give V 1 and error 0', () => {
    const { V, error } = visibilityEstimate(chapter, [
      { step: 0, d1: 40, d2: 0 },
      { step: 12, d1: 0, d2: 40 },
    ]);
    assert.ok(Math.abs(V - 1) <= TOLERANCE);
    assert.ok(Math.abs(error) <= TOLERANCE);
  });

  test('half contrast gives V 0.5 and the hand-computed error', () => {
    const steps = [
      { step: 0, d1: 30, d2: 10 },
      { step: 12, d1: 10, d2: 30 },
    ];
    const { V, error } = visibilityEstimate(chapter, steps);
    assert.ok(Math.abs(V - 0.5) <= TOLERANCE);
    assert.ok(Math.abs(error - Math.sqrt(60) / 80) <= TOLERANCE);
    const withQuadrature = visibilityEstimate(chapter, [...steps, { step: 6, d1: 40, d2: 0 }]);
    assert.ok(Math.abs(withQuadrature.V - V) < 1e-9);
  });

  test('no steps give null', () => {
    assert.equal(visibilityEstimate(chapter, []), null);
  });

  test('stepX and idealVisibility follow the chapter data', () => {
    assert.equal(stepX(chapter, 24), 1);
    assert.ok(Math.abs(idealVisibility(chapter) - VISIBILITY_CASE.value) <= VISIBILITY_TOLERANCE);
    assert.ok(Math.abs(idealVisibility(chapter) - visibility(phiDeg * DEG)) <= TOLERANCE);
    assert.ok(Math.abs(idealVisibility(chapter) - chapter.experiment.visibilityIdeal) <= 1e-3);
  });

  test('seed 7 estimate is near the ideal visibility with a standard error of 0.02 to 0.03', () => {
    const { V, error } = estimateAt(chapter, runPhotons(chapter, SEED));
    assert.ok(Math.abs(V - idealVisibility(chapter)) <= SIGMA_LIMIT * error);
    assert.ok(error >= 0.02 && error <= 0.03);
  });

  test('over seeds 1 to 60 the ideal holds and Einstein V 1 is rejected', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const photons = runPhotons(chapter, seed);
      const { V, error } = estimateAt(chapter, photons);
      assert.ok(Math.abs(V - idealVisibility(chapter)) <= run.sigmas * error, `seed ${seed}`);
      assert.ok(Math.abs(V - 1) > run.sigmas * error, `seed ${seed}`);
    }
  });
});
