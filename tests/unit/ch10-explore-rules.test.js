import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  readout,
  challengesDone,
  startSetting,
  snap,
} from '../../src/chapters/ch10-explore.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const chapter = load('../../data/chapters/ch10.json');
const golden = load('../../tests/physics/golden.json');

const near = (actual, expected, tolerance) => Math.abs(actual - expected) <= tolerance;

test('S at the golden offsets, for any a', () => {
  const { cases, tolerance } = golden.bell.chsh_offset;
  for (const c of cases) {
    const direct = readout(chapter, { a: 0, b: c.offsetDeg }).S;
    const shifted = readout(chapter, { a: 30, b: 30 + c.offsetDeg }).S;
    assert.ok(near(direct, c.value, tolerance.absolute), `offset ${c.offsetDeg} at a = 0`);
    assert.ok(near(shifted, c.value, tolerance.absolute), `offset ${c.offsetDeg} at a = 30`);
  }
});

test('the same-result share at equal angles is 1', () => {
  assert.ok(near(readout(chapter, { a: 0, b: 0 }).same, 1, 1e-12));
});

test('the same-result share is (1 + E) / 2 at the golden deltas', () => {
  const { cases, tolerance } = golden.bell.correlation;
  for (const c of cases) {
    const same = readout(chapter, { a: 0, b: c.deltaDeg }).same;
    assert.ok(near(same, (1 + c.value) / 2, tolerance.absolute), `delta ${c.deltaDeg}`);
  }
});

test('each side alone passes half at every angle', () => {
  const { value, tolerance } = golden.bell.one_side_pass;
  const r = readout(chapter, { a: 15, b: 112.5 });
  assert.ok(near(r.left, value, tolerance.absolute));
  assert.ok(near(r.right, value, tolerance.absolute));
});

test('snap keeps the angles on the 7.5 degree grid within 0 and 180', () => {
  const { angles } = chapter.explore;
  assert.equal(snap(angles, 8), 7.5);
  assert.equal(snap(angles, 181), 180);
  assert.equal(snap(angles, -3), 0);
});

test('no challenge is done at the start', () => {
  assert.deepEqual(challengesDone(chapter, startSetting(chapter)), []);
});

test('equal angles are done for correlation and for one side alone', () => {
  assert.deepEqual(challengesDone(chapter, { a: 0, b: 0 }), ['same-angle', 'one-side']);
});

test('45 degrees is one side alone, S on the wall is not beyond it', () => {
  assert.deepEqual(challengesDone(chapter, { a: 0, b: 45 }), ['one-side']);
});

test('15 degrees beats the wall but not the maximum', () => {
  assert.deepEqual(challengesDone(chapter, { a: 0, b: 15 }), ['one-side', 'beat-wall']);
});

test('22.5 degrees reaches the maximum', () => {
  assert.deepEqual(challengesDone(chapter, { a: 0, b: 22.5 }), ['one-side', 'beat-wall', 'maximum']);
});

test('112.5 degrees reaches the maximum in the other sign', () => {
  assert.deepEqual(challengesDone(chapter, { a: 0, b: 112.5 }), ['one-side', 'beat-wall', 'maximum']);
});

test('moving both sides loses the one-side challenge', () => {
  assert.deepEqual(challengesDone(chapter, { a: 7.5, b: 30 }), ['beat-wall', 'maximum']);
});

test('moving only the left side is one side alone', () => {
  assert.deepEqual(challengesDone(chapter, { a: 15, b: 67.5 }), ['one-side']);
});

test('challengesDone rejects a challenge of another type', () => {
  const copy = structuredClone(chapter);
  copy.explore.challenges[0].type = 'nope';
  assert.throws(() => challengesDone(copy, startSetting(copy)), { name: 'RangeError', message: /nope/ });
});
