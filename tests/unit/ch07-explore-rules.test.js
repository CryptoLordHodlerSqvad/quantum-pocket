import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  spreadDeg,
  startSetting,
  snap,
  hitsMm,
  challengesDone,
} from '../../src/chapters/ch07-explore.js';
import { DEG } from '../../src/chapters/ch07-scan.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const chapter = load('../../data/chapters/ch07.json');
const golden = load('../../tests/physics/golden.json');

const rms = (values) => Math.sqrt(values.reduce((sum, v) => sum + v * v, 0) / values.length);

test('spreadDeg matches the golden angular spread at 54 V', () => {
  const { cases, tolerance } = golden.waves.angular_spread_54V;
  for (const c of cases) {
    const value = spreadDeg(54, c.sigmaNm);
    assert.ok(Math.abs(value - c.value) <= tolerance.relative * Math.abs(c.value), `sigma ${c.sigmaNm}`);
  }
});

test('four times the voltage halves the spread', () => {
  assert.ok(Math.abs(spreadDeg(216, 1) / spreadDeg(54, 1) - 0.5) <= 1e-3);
});

test('snap moves a value to the nearest step and clamps it', () => {
  const { sigmaNm, voltage } = chapter.explore;
  assert.equal(snap(sigmaNm, 0.30000000000000004), 0.3);
  assert.equal(snap(voltage, 301), 300);
  assert.equal(snap(sigmaNm, 0.1), 0.2);
  assert.ok([52, 54].includes(snap(voltage, 53)));
});

test('hitsMm draws 300 frozen hits inside the screen', () => {
  const hits = hitsMm(chapter, 54, 1);
  assert.equal(hits.length, 300);
  assert.ok(Object.isFrozen(hits));
  for (const hit of hits) {
    assert.ok(Object.isFrozen(hit));
    assert.ok(Math.abs(hit.x) <= 20);
    assert.ok(hit.y >= 0 && hit.y < 1);
  }
});

test('the spot spread matches the angular spread at 10 cm', () => {
  const xs = hitsMm(chapter, 54, 1).map((hit) => hit.x);
  const expected = 100 * Math.tan(spreadDeg(54, 1) * DEG);
  assert.ok(Math.abs(rms(xs) - expected) <= 0.15 * expected);
});

test('hitsMm is deterministic for a fixed seed', () => {
  assert.deepEqual(hitsMm(chapter, 54, 1), hitsMm(chapter, 54, 1));
});

test('a narrower slit widens the same electron', () => {
  const narrow = hitsMm(chapter, 54, 1)[0];
  const wide = hitsMm(chapter, 54, 0.5)[0];
  assert.equal(wide.y, narrow.y);
  assert.ok(Math.abs(wide.x - 2 * narrow.x) <= 1e-3 * Math.abs(wide.x));
});

test('a wide spot at low voltage loses electrons beyond the screen', () => {
  const count = hitsMm(chapter, 20, 0.2).length;
  assert.ok(count < 300);
  assert.ok(count > 200);
});

test('no challenge is done at the start', () => {
  assert.deepEqual(challengesDone(chapter, startSetting(chapter)), []);
});

test('halve is done at 0.5 nm and one-degree is not', () => {
  assert.deepEqual(challengesDone(chapter, { voltage: 54, sigmaNm: 0.5 }), ['halve']);
});

test('one-degree is done at 0.8 nm only', () => {
  assert.deepEqual(challengesDone(chapter, { voltage: 54, sigmaNm: 0.8 }), ['one-degree']);
  assert.deepEqual(challengesDone(chapter, { voltage: 54, sigmaNm: 0.7 }), []);
});

test('shorter-wave is done at 216 V with the start slit', () => {
  assert.deepEqual(challengesDone(chapter, { voltage: 216, sigmaNm: 1 }), ['shorter-wave']);
  assert.ok(!challengesDone(chapter, { voltage: 216, sigmaNm: 0.9 }).includes('shorter-wave'));
});

test('challengesDone rejects a challenge of another type', () => {
  const copy = structuredClone(chapter);
  copy.explore.challenges[0].type = 'nope';
  assert.throws(() => challengesDone(copy, startSetting(copy)), { name: 'RangeError', message: /nope/ });
});
