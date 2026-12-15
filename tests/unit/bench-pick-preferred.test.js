import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickPlace } from '../../src/render/bench-pick.js';

const rects = {
  a: { left: 0, top: 0, right: 100, bottom: 100 },
  b: { left: 80, top: 0, right: 180, bottom: 100 },
};

test('pickPlace gives the tap to a preferred place that contains the point', () => {
  assert.equal(pickPlace(rects, 85, 50, ['b']), 'b');
});

test('pickPlace without preferences keeps the nearest-centre choice', () => {
  assert.equal(pickPlace(rects, 85, 50), 'a');
  assert.equal(pickPlace(rects, 85, 50, []), 'a');
});

test('pickPlace ignores a preferred place that does not contain the point', () => {
  assert.equal(pickPlace(rects, 10, 50, ['b']), 'a');
  assert.equal(pickPlace(rects, 200, 50, ['b']), null);
});

test('pickPlace picks the nearer centre among preferred places', () => {
  const three = {
    ...rects,
    c: { left: 90, top: 0, right: 300, bottom: 100 },
  };
  assert.equal(pickPlace(three, 170, 50, ['b', 'c']), 'c');
  assert.equal(pickPlace(three, 95, 50, ['b', 'c']), 'b');
});
