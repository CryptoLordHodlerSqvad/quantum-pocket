import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripLine } from '../../src/ui/explore-strip.js';

const challenges = [
  { id: 'a', key: 'k.a' },
  { id: 'b', key: 'k.b' },
  { id: 'c', key: 'k.c' },
];

test('nothing done: first challenge is open', () => {
  const line = stripLine(challenges, new Set(), []);
  assert.equal(line.key, 'explore.challengeOf');
  assert.equal(line.challenge.id, 'a');
  assert.equal(line.n, 1);
  assert.equal(line.total, 3);
  assert.equal(line.done, false);
});

test('done {a}: b is open', () => {
  const line = stripLine(challenges, new Set(['a']), []);
  assert.equal(line.key, 'explore.challengeOf');
  assert.equal(line.challenge.id, 'b');
  assert.equal(line.n, 2);
});

test('done {a, c}: first open challenge is b, not the next by solving', () => {
  const line = stripLine(challenges, new Set(['a', 'c']), []);
  assert.equal(line.challenge.id, 'b');
  assert.equal(line.n, 2);
});

test('fresh a: shows a as done', () => {
  const line = stripLine(challenges, new Set(['a']), ['a']);
  assert.equal(line.key, 'explore.challengeDone');
  assert.equal(line.challenge.id, 'a');
  assert.equal(line.done, true);
});

test('fresh [a, b]: shows the last fresh challenge, b', () => {
  const line = stripLine(challenges, new Set(['a', 'b']), ['a', 'b']);
  assert.equal(line.key, 'explore.challengeDone');
  assert.equal(line.challenge.id, 'b');
});

test('all done, nothing fresh: all three done', () => {
  const line = stripLine(challenges, new Set(['a', 'b', 'c']), []);
  assert.equal(line.key, 'explore.challengesAll');
  assert.equal(line.challenge, null);
  assert.equal(line.done, true);
});

test('all done, c fresh: shows c as done', () => {
  const line = stripLine(challenges, new Set(['a', 'b', 'c']), ['c']);
  assert.equal(line.key, 'explore.challengeDone');
  assert.equal(line.challenge.id, 'c');
});
