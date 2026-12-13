import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  pointsFor,
  shellRadii,
  sliceHalf,
  slicePm,
  shellCounts,
  challengesDone,
} from '../../src/chapters/ch08-explore.js';
import { HYDROGEN, lengthUnitPm } from '../../src/engine/hydrogen.js';
import { clampOrbital, cloudExtent } from '../../src/ui/orbital-state.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const chapter = load('../../data/chapters/ch08.json');
const golden = load('../physics/golden.json');
const UNIT_PM = lengthUnitPm(HYDROGEN);

test('points grow linearly from 150000 at n = 1 to 400000 at n = 4', () => {
  assert.deepEqual(
    [1, 2, 3, 4].map((n) => pointsFor(chapter, n)),
    [150000, 233333, 316667, 400000],
  );
});

test('shellRadii: 1s has none, 2s has the golden reduced-mass node', () => {
  const { value, tolerance } = golden.hydrogen.node_2s_reduced_mass;
  assert.deepEqual(shellRadii(1, 0), []);
  const [node] = shellRadii(2, 0);
  assert.ok(Math.abs(node - value) <= tolerance.absolute);
});

test('shellRadii: two ascending radii for 3s and 4p', () => {
  for (const [n, l] of [
    [3, 0],
    [4, 1],
  ]) {
    const radii = shellRadii(n, l);
    assert.equal(radii.length, 2);
    assert.ok(radii[0] < radii[1]);
  }
});

test('shellRadii count is n - l - 1 for every orbital up to n = 4', () => {
  for (let n = 1; n <= 4; n += 1) {
    for (let l = 0; l < n; l += 1) {
      assert.equal(shellRadii(n, l).length, n - l - 1, `n=${n} l=${l}`);
    }
  }
});

test('slice is 0.2 length units at n = 2 and 0.8 at n = 4', () => {
  assert.ok(Math.abs(slicePm(2) - 0.2 * UNIT_PM) <= 0.01);
  assert.equal(sliceHalf(4), 0.8);
});

test('shellCounts on the 2s node: two inside, two within 1 pm', () => {
  const positions = new Float32Array([1, 0, 0, 0, 1.999, 0, 0, 0, 2.0005, 0, 0, 3]);
  assert.deepEqual(shellCounts(positions, 2, 0), { inside: 2, near: 2 });
});

test('shellCounts on 1s (no node) is zero', () => {
  const positions = new Float32Array([1, 0, 0, 0, 1.999, 0]);
  assert.deepEqual(shellCounts(positions, 1, 0), { inside: 0, near: 0 });
});

test('challengesDone names the challenges each orbital completes', () => {
  assert.deepEqual(challengesDone(chapter, { n: 2, l: 0 }), ['empty-shell']);
  assert.deepEqual(challengesDone(chapter, { n: 3, l: 0 }), ['two-nodes']);
  assert.deepEqual(challengesDone(chapter, { n: 4, l: 1 }), ['two-nodes', 'not-round']);
  assert.deepEqual(challengesDone(chapter, { n: 2, l: 1 }), ['not-round']);
  assert.deepEqual(challengesDone(chapter, { n: 1, l: 0 }), []);
});

test('cloudExtent is 4 n^2 + 6: 10 at n = 1, 70 at n = 4', () => {
  assert.equal(cloudExtent(1), 10);
  assert.equal(cloudExtent(4), 70);
});

test('lab screen uses the shared cloudExtent instead of its own extentOf', () => {
  const source = read('../../src/ui/lab-screen.js');
  assert.ok(!source.includes('function extentOf'));
  assert.match(source, /import \{[^}]*\bcloudExtent\b[^}]*\} from '\.\/orbital-state\.js'/);
});

test('the lab and the chapter share the top level maxN', () => {
  assert.equal(clampOrbital({ n: 9, l: 0, m: 0 }).n, chapter.explore.orbitals.maxN);
});
