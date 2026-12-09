import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clampOrbital, orbitalName, step } from '../../src/ui/orbital-state.js';

const names = JSON.parse(readFileSync(new URL('../../data/physics/orbital-names.json', import.meta.url), 'utf8'));

test('clampOrbital keeps n within 1..4', () => {
  assert.deepEqual(clampOrbital({ n: 0, l: 0, m: 0 }), { n: 1, l: 0, m: 0 });
  assert.deepEqual(clampOrbital({ n: 9, l: 0, m: 0 }), { n: 4, l: 0, m: 0 });
});

test('clampOrbital clamps l to n - 1 and then m to ±l', () => {
  assert.deepEqual(clampOrbital({ n: 3, l: 5, m: 2 }), { n: 3, l: 2, m: 2 });
  assert.deepEqual(clampOrbital({ n: 3, l: 2, m: -4 }), { n: 3, l: 2, m: -2 });
  assert.deepEqual(clampOrbital({ n: 3, l: -1, m: 0 }), { n: 3, l: 0, m: 0 });
});

test('step at the n maximum stays at 4', () => {
  assert.deepEqual(step({ n: 4, l: 3, m: 0 }, 'n', 1), { n: 4, l: 3, m: 0 });
});

test('lowering n clamps l and m', () => {
  assert.deepEqual(step({ n: 3, l: 2, m: 2 }, 'n', -1), { n: 2, l: 1, m: 1 });
});

test('m - 1 at -l stays at -l', () => {
  assert.deepEqual(step({ n: 2, l: 1, m: -1 }, 'm', -1), { n: 2, l: 1, m: -1 });
});

test('orbitalName uses letters and subscripts', () => {
  assert.equal(orbitalName({ n: 1, l: 0, m: 0 }, names), '1s');
  assert.equal(orbitalName({ n: 2, l: 1, m: 1 }, names), '2px');
  assert.equal(orbitalName({ n: 3, l: 2, m: -2 }, names), '3dxy');
});
