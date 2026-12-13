import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PROBABILITY_SAMPLES,
  startAngle,
  snapAngle,
  markerValues,
  probabilityCurves,
  challengesDone,
} from '../../src/chapters/ch11-explore.js';
import { xMax } from '../../src/chapters/ch11.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const chapter = load('../../data/chapters/ch11.json');
const golden = load('../../tests/physics/golden.json');

const ANGLES = Array.from({ length: 91 }, (_, i) => i);

function goldenValue(name, markerDeg) {
  return golden.interferometer[name].cases.find((c) => c.markerDeg === markerDeg).value;
}

test('the slider starts at 0 with no challenge done', () => {
  assert.equal(startAngle(chapter), 0);
  assert.deepEqual(challengesDone(chapter, 0), []);
});

test('snapAngle moves to the nearest whole degree and clamps', () => {
  assert.equal(snapAngle(chapter, 44.6), 45);
  assert.equal(snapAngle(chapter, -3), 0);
  assert.equal(snapAngle(chapter, 120), 90);
});

test('markerValues at 45 degrees matches the golden visibility and likelihood', () => {
  const { V, L } = markerValues(45);
  assert.ok(Math.abs(V - goldenValue('visibility', 45)) <= golden.interferometer.visibility.tolerance.absolute);
  assert.ok(Math.abs(L - goldenValue('likelihood', 45)) <= golden.interferometer.likelihood.tolerance.absolute);
});

test('V squared plus D squared is 1 and L is (1 + D) / 2 at every whole degree', () => {
  for (const angle of ANGLES) {
    const { V, D, L } = markerValues(angle);
    assert.ok(Math.abs(V * V + D * D - 1) <= 1e-12, `angle ${angle}`);
    assert.ok(Math.abs(L - (1 + D) / 2) <= 1e-12, `angle ${angle}`);
  }
});

test('markerValues at 0 degrees is V 1, D 0, L 0.5', () => {
  const { V, D, L } = markerValues(0);
  assert.ok(Math.abs(V - 1) <= 1e-12);
  assert.ok(Math.abs(D) <= 1e-12);
  assert.ok(Math.abs(L - 0.5) <= 1e-12);
});

test('probabilityCurves gives 97 points per detector from 0 to 2 wavelengths', () => {
  const { d1, d2 } = probabilityCurves(chapter, 45);
  assert.equal(PROBABILITY_SAMPLES, 97);
  assert.equal(d1.length, 97);
  assert.equal(d2.length, 97);
  assert.equal(d1[0].x, 0);
  assert.ok(Math.abs(d1[96].x - 2) <= 1e-12);
  assert.equal(xMax(chapter), 2);
});

test('probabilityCurves at 45 degrees starts at (1 + sqrt(1/2)) / 2 and the detectors sum to 1', () => {
  const { d1, d2 } = probabilityCurves(chapter, 45);
  assert.ok(Math.abs(d1[0].y - (1 + Math.SQRT1_2) / 2) <= 1e-12);
  d1.forEach((point, i) => assert.ok(Math.abs(point.y + d2[i].y - 1) <= 1e-12, `point ${i}`));
});

test('probabilityCurves at 90 degrees is flat at 0.5', () => {
  for (const point of probabilityCurves(chapter, 90).d1) {
    assert.ok(Math.abs(point.y - 0.5) <= 1e-12, `x ${point.x}`);
  }
});

test('each challenge is done exactly inside its tolerance and the engine gives its target there', () => {
  for (const challenge of chapter.explore.challenges) {
    const { phiDeg, toleranceDeg } = challenge;
    for (const angle of ANGLES) {
      const inside = Math.abs(angle - phiDeg) <= toleranceDeg;
      assert.equal(challengesDone(chapter, angle).includes(challenge.id), inside, `${challenge.id} at ${angle}`);
      if (!inside) continue;
      if (challenge.type === 'visibilityTarget') {
        assert.ok(Math.abs(markerValues(angle).V - challenge.visibility) <= 0.035, `${challenge.id} at ${angle}`);
      }
      if (challenge.type === 'guessTarget') {
        assert.ok(Math.abs(markerValues(angle).L - challenge.guess) <= 0.02, `${challenge.id} at ${angle}`);
      }
    }
    for (const outside of [phiDeg - toleranceDeg - 1, phiDeg + toleranceDeg + 1]) {
      if (outside < 0 || outside > 90) continue;
      assert.ok(!challengesDone(chapter, outside).includes(challenge.id), `${challenge.id} at ${outside}`);
    }
  }
});

test('only dark is done at 90 degrees and nothing at 89', () => {
  assert.deepEqual(challengesDone(chapter, 90), ['dark']);
  assert.deepEqual(challengesDone(chapter, 89), []);
});

test('the visibility is still above 0.85 at 30 degrees', () => {
  assert.ok(markerValues(30).V > 0.85);
});

test('challengesDone rejects a challenge of another type', () => {
  const copy = structuredClone(chapter);
  copy.explore.challenges[0].type = 'nope';
  assert.throws(() => challengesDone(copy, 0), { name: 'RangeError', message: /nope/ });
});
