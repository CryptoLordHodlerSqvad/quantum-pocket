import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listenForDrag } from '../../src/ui/bench-drag.js';

function fakeTimers() {
  let timer = null;
  return {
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
    pending: () => timer !== null,
  };
}

function pointer(type, props = {}) {
  const event = new Event(type, { cancelable: true });
  Object.assign(event, {
    pointerId: 1,
    isPrimary: true,
    pointerType: 'touch',
    button: 0,
    clientX: 0,
    clientY: 0,
    ...props,
  });
  return event;
}

function setup({ signal } = {}) {
  const target = new EventTarget();
  const timers = fakeTimers();
  const calls = { start: 0, drop: 0, cancel: 0 };
  listenForDrag(target, {
    canStart: () => 'cavity',
    onStart: () => {
      calls.start += 1;
    },
    onMove: () => {},
    onDrop: () => {
      calls.drop += 1;
    },
    onCancel: () => {
      calls.cancel += 1;
    },
    setTimer: timers.setTimer,
    clearTimer: timers.clearTimer,
    signal,
  });
  return { target, timers, calls };
}

test('after abort a pointerdown sets no timer and a click is not prevented', () => {
  const controller = new AbortController();
  const { target, timers } = setup({ signal: controller.signal });
  controller.abort();
  target.dispatchEvent(pointer('pointerdown'));
  assert.equal(timers.pending(), false);
  const click = pointer('click');
  target.dispatchEvent(click);
  assert.equal(click.defaultPrevented, false);
});

test('without abort the same pointerdown sets the timer', () => {
  const controller = new AbortController();
  const { target, timers } = setup({ signal: controller.signal });
  target.dispatchEvent(pointer('pointerdown'));
  assert.equal(timers.pending(), true);
});

test('a second primary pointerdown during a drag cancels it once and never drops', () => {
  const { target, timers, calls } = setup();
  target.dispatchEvent(pointer('pointerdown'));
  timers.fire();
  assert.equal(calls.start, 1);
  target.dispatchEvent(pointer('pointerdown', { pointerId: 2 }));
  assert.equal(calls.cancel, 1);
  assert.equal(calls.drop, 0);
});

test('a second primary pointerdown that starts nothing ends the drag, with no timer left', () => {
  const ids = ['cavity', null];
  const target = new EventTarget();
  const timers = fakeTimers();
  const calls = { drop: 0, cancel: 0 };
  listenForDrag(target, {
    canStart: () => ids.shift(),
    onStart: () => {},
    onMove: () => {},
    onDrop: () => {
      calls.drop += 1;
    },
    onCancel: () => {
      calls.cancel += 1;
    },
    setTimer: timers.setTimer,
    clearTimer: timers.clearTimer,
  });
  target.dispatchEvent(pointer('pointerdown'));
  timers.fire();
  target.dispatchEvent(pointer('pointerdown', { pointerId: 2 }));
  assert.equal(calls.cancel, 1);
  assert.equal(calls.drop, 0);
  assert.equal(timers.pending(), false);
});

test('a second pointerdown with only a pending press calls onCancel zero times', () => {
  const { target, timers, calls } = setup();
  target.dispatchEvent(pointer('pointerdown'));
  assert.equal(timers.pending(), true);
  target.dispatchEvent(pointer('pointerdown', { pointerId: 2 }));
  assert.equal(calls.cancel, 0);
});
