import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bits, uniform, createStream } from '../../src/engine/rng.js';

test('bits matches the reference values of the algorithm', () => {
  assert.equal(bits(42, 'physics', 0, 0), 1916387071);
  assert.equal(bits(42, 'physics', 1, 0), 4043252328);
  assert.equal(bits(42, 'effects', 0, 0), 675212788);
  assert.equal(bits(7, 'physics', 4294967301, 3), 1855588087);
});

test('uniform matches the reference doubles', () => {
  assert.equal(uniform(1, 'physics', 0), 0.7705088297132424);
  assert.equal(uniform(1, 'physics', 3, 2), 0.7656712649694006);
});

test('count of values below 0.5 over 100000 events is exact', () => {
  const physics = createStream(1, 'physics');
  let below = 0;
  for (let i = 0; i < 100000; i += 1) {
    if (physics.at(i) < 0.5) below += 1;
  }
  assert.equal(below, 50110);
});

test('value does not depend on the order of draws', () => {
  const physics = createStream(1, 'physics');
  const before = physics.at(500);
  for (let i = 999; i >= 0; i -= 1) physics.at(i);
  assert.equal(physics.at(500), before);
});

test('event first draw equals at(i) and draws are reproducible and distinct', () => {
  const physics = createStream(1, 'physics');
  const draw = physics.event(9);
  const first = draw.next();
  assert.equal(first, physics.at(9));
  const values = [first, draw.next(), draw.next(), draw.next(), draw.next()];
  const again = physics.event(9);
  const repeat = [again.next(), again.next(), again.next(), again.next(), again.next()];
  assert.deepEqual(repeat, values);
  assert.equal(new Set(values).size, 5);
});

test('physics and effects streams never give the same value at the same index', () => {
  const physics = createStream(3, 'physics');
  const effects = createStream(3, 'effects');
  for (let i = 0; i < 1000; i += 1) {
    assert.notEqual(physics.at(i), effects.at(i));
  }
});

test('all values lie in [0, 1)', () => {
  const physics = createStream(1, 'physics');
  for (let i = 0; i < 10000; i += 1) {
    const value = physics.at(i);
    assert.ok(value >= 0 && value < 1);
  }
});

test('invalid arguments throw TypeError', () => {
  assert.throws(() => createStream(1.5, 'physics'), TypeError);
  assert.throws(() => createStream(-1, 'physics'), TypeError);
  assert.throws(() => createStream(2 ** 32, 'physics'), TypeError);
  assert.throws(() => createStream(1, 'audio'), TypeError);
  assert.throws(() => createStream(1, 'physics').at(-1), TypeError);
  assert.throws(() => createStream(1, 'physics').at(0.5), TypeError);
});
