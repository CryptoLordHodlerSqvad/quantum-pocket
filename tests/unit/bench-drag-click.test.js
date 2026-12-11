import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listenForDrag } from '../../src/ui/bench-drag.js';

function fakeTarget() {
  const listeners = {};
  let timer = null;
  return {
    addEventListener(type, fn) {
      (listeners[type] ??= []).push(fn);
    },
    setPointerCapture() {},
    fire(type, props = {}) {
      const event = {
        pointerId: 1,
        isPrimary: true,
        pointerType: 'touch',
        button: 0,
        clientX: 0,
        clientY: 0,
        target: {},
        cancelable: true,
        prevented: 0,
        stopped: 0,
        preventDefault() {
          this.prevented += 1;
        },
        stopPropagation() {
          this.stopped += 1;
        },
        ...props,
      };
      for (const fn of listeners[type] ?? []) fn(event);
      return event;
    },
    timers: {
      setTimer(fn) {
        timer = { fn, id: 1 };
        return timer.id;
      },
      clearTimer(id) {
        if (timer && timer.id === id) timer = null;
      },
      fire() {
        const pending = timer;
        timer = null;
        pending?.fn();
      },
    },
  };
}

function setup({ canStart = () => 'cavity' } = {}) {
  const target = fakeTarget();
  const calls = { drop: 0 };
  listenForDrag(target, {
    canStart,
    onStart() {},
    onMove() {},
    onDrop() {
      calls.drop += 1;
    },
    onCancel() {},
    setTimer: target.timers.setTimer,
    clearTimer: target.timers.clearTimer,
  });
  return { target, calls };
}

test('a primary pointerdown that starts nothing clears the click suppression of a drop', () => {
  const ids = ['cavity', null];
  const { target, calls } = setup({ canStart: () => ids.shift() });
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.timers.fire();
  target.fire('pointerup', { clientX: 1, clientY: 1 });
  assert.equal(calls.drop, 1);
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  assert.equal(target.fire('click').prevented, 0);
});

test('a click right after a drop, with no pointerdown between, is prevented', () => {
  const { target } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.timers.fire();
  target.fire('pointerup', { clientX: 1, clientY: 1 });
  assert.equal(target.fire('click').prevented, 1);
});
