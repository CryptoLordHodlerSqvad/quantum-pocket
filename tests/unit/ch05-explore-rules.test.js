import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_MAGNETS,
  polarizerAngle,
  startMagnets,
  addMagnet,
  removeMagnet,
  chainSplits,
  challengesDone,
} from '../../src/chapters/ch05-explore.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const chapter = load('../../data/chapters/ch05.json');
const golden = load('../../tests/physics/golden.json');

test('startMagnets is the vertical magnet', () => {
  assert.deepEqual(startMagnets(chapter), ['z']);
});

test('addMagnet grows the row up to MAX_MAGNETS and keeps the input', () => {
  const one = ['z'];
  const two = addMagnet(one, 'x');
  const three = addMagnet(two, 'z');
  assert.equal(MAX_MAGNETS, 3);
  assert.deepEqual(two, ['z', 'x']);
  assert.deepEqual(three, ['z', 'x', 'z']);
  assert.equal(addMagnet(three, 'x'), three);
  assert.deepEqual(one, ['z']);
  assert.deepEqual(two, ['z', 'x']);
});

test('removeMagnet shrinks the row down to one magnet and keeps the input', () => {
  const three = ['z', 'x', 'z'];
  const two = removeMagnet(three);
  const one = removeMagnet(two);
  assert.deepEqual(two, ['z', 'x']);
  assert.deepEqual(one, ['z']);
  assert.equal(removeMagnet(one), one);
  assert.deepEqual(three, ['z', 'x', 'z']);
});

test('the first magnet passes half of the unpolarised beam', () => {
  const { tolerance, value } = golden.stern_gerlach.unpolarised_up;
  assert.ok(Math.abs(chainSplits(chapter, ['z'])[0].plus - value) <= tolerance.absolute);
});

test('the last magnet of each challenge gives its probability', () => {
  for (const challenge of chapter.explore.challenges) {
    const splits = chainSplits(chapter, challenge.magnets);
    const last = splits[splits.length - 1];
    assert.ok(Math.abs(last.plus - challenge.probability) <= 1e-12, challenge.id);
  }
});

test('plus and minus add to one at every magnet', () => {
  for (const { plus, minus } of chainSplits(chapter, ['z', 'x', 'z'])) {
    assert.ok(Math.abs(plus + minus - 1) <= 1e-12);
  }
});

test('chainSplits names each magnet in the row', () => {
  assert.equal(chainSplits(chapter, ['z', 'x'])[0].id, 'z');
});

test('polarizerAngle is half the spin angle in radians', () => {
  assert.ok(Math.abs(polarizerAngle(chapter, 'x') - Math.PI / 4) <= 1e-15);
  assert.throws(() => polarizerAngle(chapter, 'y'), RangeError);
});

test('challengesDone lists the challenges that match the row', () => {
  assert.deepEqual(challengesDone(chapter, ['z']), []);
  assert.deepEqual(challengesDone(chapter, ['z', 'z']), ['z-then-z']);
  assert.deepEqual(challengesDone(chapter, ['z', 'x']), ['z-then-x']);
  assert.deepEqual(challengesDone(chapter, ['z', 'x', 'z']), ['z-x-z']);
});

test('challengesDone rejects a challenge of another type', () => {
  const copy = structuredClone(chapter);
  copy.explore.challenges[0].type = 'angle';
  assert.throws(() => challengesDone(copy, ['z', 'z']), RangeError);
});
