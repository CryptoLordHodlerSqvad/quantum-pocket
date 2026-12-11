import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listenForTaps } from '../../src/ui/bench-tap.js';

function fakeTarget() {
  const listeners = {};
  return {
    listeners,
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
}

function setup() {
  const target = fakeTarget();
  const taps = [];
  const stop = listenForTaps(target, (x, y) => taps.push([x, y]));
  return { target, taps, stop };
}

test('a short move between down and up is a tap at the up point', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointerup', { clientX: 5, clientY: 5 });
  assert.deepEqual(taps, [[5, 5]]);
});

test('a drag past the slop is not a tap', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointerup', { clientX: 20, clientY: 0 });
  assert.deepEqual(taps, []);
});

test('a cancelled pointer is not a tap', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointercancel');
  target.fire('pointerup', { clientX: 0, clientY: 0 });
  assert.deepEqual(taps, []);
});

test('an up from another pointer is not a tap', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
  target.fire('pointerup', { pointerId: 2, clientX: 0, clientY: 0 });
  assert.deepEqual(taps, []);
});

test('a non-primary pointer is not a tap', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { isPrimary: false, clientX: 0, clientY: 0 });
  target.fire('pointerup', { isPrimary: false, clientX: 0, clientY: 0 });
  assert.deepEqual(taps, []);
});

test('the returned stop function removes every listener', () => {
  const { target, taps, stop } = setup();
  stop();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointerup', { clientX: 0, clientY: 0 });
  assert.deepEqual(taps, []);
  for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
    assert.equal(target.listeners[type].length, 0);
  }
});
