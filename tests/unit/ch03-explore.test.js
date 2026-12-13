import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  challengesDone,
  metalCharge,
  relativeFlashes,
} from '../../src/chapters/ch03-explore.js';
import { DEG } from '../../src/chapters/ch03.js';

const ch03 = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../data/chapters/ch03.json', import.meta.url)), 'utf8'),
);

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.abs(expected), `${actual} != ${expected}`);
}

test('relativeFlashes is 1 for gold at the reference point', () => {
  close(relativeFlashes(ch03, 'gold', 7.7, 15), 1);
});

test('relativeFlashes scales as Z squared for aluminium', () => {
  close(relativeFlashes(ch03, 'aluminium', 7.7, 15), (13 / 79) ** 2);
});

test('relativeFlashes scales as 1 over E squared', () => {
  close(relativeFlashes(ch03, 'gold', 3.85, 15), 4);
});

test('relativeFlashes follows cosec^4 of half the angle', () => {
  close(relativeFlashes(ch03, 'gold', 7.7, 150), (Math.sin(7.5 * DEG) / Math.sin(75 * DEG)) ** 4);
});

test('metalCharge returns Z of a known metal', () => {
  assert.equal(metalCharge(ch03, 'tin'), 50);
});

test('metalCharge rejects an unknown metal', () => {
  assert.throws(() => metalCharge(ch03, 'lead'), RangeError);
});

test('challengesDone is empty at 45 degrees with gold', () => {
  assert.deepEqual(challengesDone({ chapter: ch03, metal: 'gold', energy: 7.7, angle: 45 }), []);
});

test('challengesDone at gold 7.7 MeV 105 degrees gives back and thousandth', () => {
  assert.deepEqual(challengesDone({ chapter: ch03, metal: 'gold', energy: 7.7, angle: 105 }), [
    'back',
    'thousandth',
  ]);
});

test('challengesDone at gold 7.7 MeV 90 degrees: not beyond 90, ratio above a thousandth', () => {
  assert.deepEqual(challengesDone({ chapter: ch03, metal: 'gold', energy: 7.7, angle: 90 }), []);
});

test('challengesDone at copper 3.8 MeV 45 degrees gives slower', () => {
  assert.deepEqual(challengesDone({ chapter: ch03, metal: 'copper', energy: 3.8, angle: 45 }), ['slower']);
});

test('challengesDone at copper 3.9 MeV 45 degrees gives nothing', () => {
  assert.deepEqual(challengesDone({ chapter: ch03, metal: 'copper', energy: 3.9, angle: 45 }), []);
});

test('challengesDone at silver 2.5 MeV 150 degrees gives back, slower and thousandth', () => {
  assert.deepEqual(challengesDone({ chapter: ch03, metal: 'silver', energy: 2.5, angle: 150 }), [
    'back',
    'slower',
    'thousandth',
  ]);
});
