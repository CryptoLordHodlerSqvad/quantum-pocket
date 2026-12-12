import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listenForOrbit } from '../../src/ui/bench-orbit.js';

function fakeTarget({ capture = true } = {}) {
  const listeners = {};
  const captures = [];
  const target = {
    listeners,
    captures,
    addEventListener(type, fn) {
      (listeners[type] ??= []).push(fn);
    },
    removeEventListener(type, fn) {
      listeners[type] = (listeners[type] ?? []).filter((item) => item !== fn);
    },
    fire(type, { pointerId = 1, isPrimary = true, clientX = 0, clientY = 0 } = {}) {
      for (const fn of listeners[type] ?? []) fn({ pointerId, isPrimary, clientX, clientY });
    },
  };
  if (capture) target.setPointerCapture = (id) => captures.push(id);
  return target;
}

function setup(options) {
  const target = fakeTarget(options);
  const turns = [];
  const pinches = [];
  const stop = listenForOrbit(target, {
    onTurn: (dx) => turns.push(dx),
    onPinch: (ratio, x, y) => pinches.push([ratio, x, y]),
  });
  return { target, turns, pinches, stop };
}

test('a horizontal move past the slop turns once, from the current point', () => {
  const { target, turns } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 30, clientY: 0 });
  target.fire('pointermove', { clientX: 40, clientY: 0 });
  assert.deepEqual(turns, [10]);
  assert.deepEqual(target.captures, [1]);
});

test('a move under the slop does not turn', () => {
  const { target, turns } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 8, clientY: 0 });
  assert.deepEqual(turns, []);
});

test('a vertical move does not turn', () => {
  const { target, turns } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 5, clientY: 30 });
  assert.deepEqual(turns, []);
});

test('moving back after a turn gives a negative delta', () => {
  const { target, turns } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 30, clientY: 0 });
  target.fire('pointermove', { clientX: 40, clientY: 0 });
  target.fire('pointermove', { clientX: 20, clientY: 0 });
  assert.deepEqual(turns, [10, -20]);
});

test('two pointers moving apart report the ratio and the midpoint', () => {
  const { target, pinches } = setup();
  target.fire('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
  target.fire('pointerdown', { pointerId: 2, clientX: 100, clientY: 0 });
  target.fire('pointermove', { pointerId: 2, clientX: 200, clientY: 0 });
  assert.deepEqual(pinches, [[2, 100, 0]]);
});

test('after a pinch, one finger left on the glass does not turn', () => {
  const { target, turns } = setup();
  target.fire('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
  target.fire('pointerdown', { pointerId: 2, clientX: 100, clientY: 0 });
  target.fire('pointermove', { pointerId: 2, clientX: 200, clientY: 0 });
  target.fire('pointerup', { pointerId: 2, clientX: 200, clientY: 0 });
  target.fire('pointermove', { pointerId: 1, clientX: 30, clientY: 0 });
  assert.deepEqual(turns, []);
});

test('pointercancel ends the turn', () => {
  const { target, turns } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 30, clientY: 0 });
  target.fire('pointercancel', { clientX: 30, clientY: 0 });
  target.fire('pointermove', { clientX: 40, clientY: 0 });
  assert.deepEqual(turns, []);
});

test('a third pointer is ignored', () => {
  const { target, pinches } = setup();
  target.fire('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
  target.fire('pointerdown', { pointerId: 2, clientX: 100, clientY: 0 });
  target.fire('pointerdown', { pointerId: 3, clientX: 500, clientY: 0 });
  target.fire('pointermove', { pointerId: 3, clientX: 900, clientY: 0 });
  assert.deepEqual(pinches, []);
});

test('the returned stop function removes every listener', () => {
  const { target, turns, pinches, stop } = setup();
  stop();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 30, clientY: 0 });
  target.fire('pointermove', { clientX: 40, clientY: 0 });
  target.fire('pointerup', { clientX: 40, clientY: 0 });
  assert.deepEqual(turns, []);
  assert.deepEqual(pinches, []);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    assert.equal(target.listeners[type].length, 0);
  }
});

test('a target without setPointerCapture does not throw', () => {
  const { target, turns } = setup({ capture: false });
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 30, clientY: 0 });
  target.fire('pointermove', { clientX: 40, clientY: 0 });
  assert.deepEqual(turns, [10]);
});

test('after a pinch, the finger left on the glass neither pinches nor turns until every finger is up', () => {
  const { target, turns, pinches } = setup();
  target.fire('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
  target.fire('pointerdown', { pointerId: 2, clientX: 100, clientY: 0 });
  target.fire('pointermove', { pointerId: 2, clientX: 200, clientY: 0 });
  target.fire('pointerup', { pointerId: 2, clientX: 200, clientY: 0 });
  target.fire('pointermove', { pointerId: 1, clientX: 60, clientY: 0 });
  target.fire('pointerup', { pointerId: 1, clientX: 60, clientY: 0 });
  target.fire('pointerdown', { pointerId: 3, clientX: 0, clientY: 0 });
  target.fire('pointermove', { pointerId: 3, clientX: 30, clientY: 0 });
  target.fire('pointermove', { pointerId: 3, clientX: 40, clientY: 0 });
  assert.equal(pinches.length, 1);
  assert.deepEqual(turns, [10]);
});
