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
    fire(type, { pointerId = 1, isPrimary = true, clientX = 0, clientY = 0, timeStamp = 0 } = {}) {
      for (const fn of listeners[type] ?? []) {
        fn({ pointerId, isPrimary, clientX, clientY, timeStamp });
      }
    },
  };
}

function setup() {
  const target = fakeTarget();
  const taps = [];
  const stop = listenForTaps(target, (x, y, t) => taps.push([x, y, t]));
  return { target, taps, stop };
}

test('a turn that drifts back to the start is not a tap', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 30, clientY: 0 });
  target.fire('pointermove', { clientX: 2, clientY: 0 });
  target.fire('pointerup', { clientX: 2, clientY: 0 });
  assert.deepEqual(taps, []);
});

test('a second finger landing drops the pending tap of the first', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
  target.fire('pointerdown', { pointerId: 2, isPrimary: false, clientX: 50, clientY: 0 });
  target.fire('pointerup', { pointerId: 1, clientX: 0, clientY: 0 });
  assert.deepEqual(taps, []);
});

test('a move under the slop keeps the tap', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 5, clientY: 0 });
  target.fire('pointerup', { clientX: 5, clientY: 0 });
  assert.deepEqual(taps, [[5, 0, 0]]);
});

test('the tap passes the up event time stamp', () => {
  const { target, taps } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0, timeStamp: 100 });
  target.fire('pointerup', { clientX: 0, clientY: 0, timeStamp: 250 });
  assert.deepEqual(taps, [[0, 0, 250]]);
});

test('stop removes the pointermove listener', () => {
  const { target, stop } = setup();
  stop();
  assert.doesNotThrow(() => target.fire('pointermove', { clientX: 40, clientY: 0 }));
  assert.equal(target.listeners.pointermove.length, 0);
});
