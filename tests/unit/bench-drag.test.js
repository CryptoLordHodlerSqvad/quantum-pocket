import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listenForDrag } from '../../src/ui/bench-drag.js';

function fakeTarget() {
  const listeners = {};
  let timer = null;
  return {
    listeners,
    capture: [],
    addEventListener(type, fn) {
      (listeners[type] ??= []).push(fn);
    },
    setPointerCapture(id) {
      this.capture.push(id);
    },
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
      pending: () => timer !== null,
    },
  };
}

function setup({ canStart = () => 'cavity' } = {}) {
  const target = fakeTarget();
  const calls = { start: [], move: [], drop: [], cancel: 0 };
  const cancel = listenForDrag(target, {
    canStart,
    onStart: (...args) => calls.start.push(args),
    onMove: (x, y) => calls.move.push([x, y]),
    onDrop: (x, y) => calls.drop.push([x, y]),
    onCancel: () => {
      calls.cancel += 1;
    },
    setTimer: target.timers.setTimer,
    clearTimer: target.timers.clearTimer,
  });
  return { target, calls, cancel };
}

test('a long press starts the drag, then moves and drops', () => {
  const { target, calls } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.timers.fire();
  target.fire('pointermove', { clientX: 30, clientY: 40 });
  target.fire('pointerup', { clientX: 50, clientY: 60 });
  assert.deepEqual(calls.start, [['cavity', 0, 0]]);
  assert.deepEqual(target.capture, [1]);
  assert.deepEqual(calls.move, [[30, 40]]);
  assert.deepEqual(calls.drop, [[50, 60]]);
});

test('a move past the slop before the timer cancels the press', () => {
  const { target, calls } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 0, clientY: 12 });
  assert.equal(target.timers.pending(), false);
  target.timers.fire();
  target.fire('pointerup', { clientX: 0, clientY: 12 });
  assert.deepEqual(calls.start, []);
  assert.deepEqual(calls.drop, []);
});

test('a move within the slop keeps the latest position for the start', () => {
  const { target, calls } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointermove', { clientX: 3, clientY: 4 });
  target.timers.fire();
  assert.deepEqual(calls.start, [['cavity', 3, 4]]);
});

test('a release before the timer is not a drag', () => {
  const { target, calls } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.fire('pointerup', { clientX: 0, clientY: 0 });
  assert.equal(target.timers.pending(), false);
  assert.deepEqual(calls.start, []);
  assert.deepEqual(calls.drop, []);
  assert.equal(target.fire('click').prevented, 0);
});

test('the click after a drop is prevented and stopped once', () => {
  const { target } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.timers.fire();
  target.fire('pointerup', { clientX: 1, clientY: 1 });
  const first = target.fire('click');
  assert.equal(first.prevented, 1);
  assert.equal(first.stopped, 1);
  const second = target.fire('click');
  assert.equal(second.prevented, 0);
  assert.equal(second.stopped, 0);
});

test('pointercancel during a drag calls onCancel and not onDrop', () => {
  const { target, calls } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.timers.fire();
  target.fire('pointercancel');
  assert.equal(calls.cancel, 1);
  assert.deepEqual(calls.drop, []);
});

test('touchmove is prevented only after the start and when cancelable', () => {
  const { target } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  assert.equal(target.fire('touchmove').prevented, 0);
  target.timers.fire();
  assert.equal(target.fire('touchmove').prevented, 1);
  assert.equal(target.fire('touchmove', { cancelable: false }).prevented, 0);
});

test('contextmenu is prevented during a press and not without one', () => {
  const { target } = setup();
  assert.equal(target.fire('contextmenu').prevented, 0);
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  assert.equal(target.fire('contextmenu').prevented, 1);
});

test('no press starts when canStart returns null', () => {
  const { target } = setup({ canStart: () => null });
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  assert.equal(target.timers.pending(), false);
});

test('a secondary mouse button or a non-primary pointer sets no timer', () => {
  const { target } = setup();
  target.fire('pointerdown', { pointerType: 'mouse', button: 2 });
  assert.equal(target.timers.pending(), false);
  target.fire('pointerdown', { isPrimary: false });
  assert.equal(target.timers.pending(), false);
});

test('events of another pointer change nothing', () => {
  const { target, calls } = setup();
  target.fire('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
  target.fire('pointermove', { pointerId: 2, clientX: 0, clientY: 50 });
  assert.equal(target.timers.pending(), true);
  target.timers.fire();
  target.fire('pointerup', { pointerId: 2, clientX: 9, clientY: 9 });
  target.fire('pointercancel', { pointerId: 2 });
  assert.deepEqual(calls.start, [['cavity', 0, 0]]);
  assert.deepEqual(calls.drop, []);
  assert.equal(calls.cancel, 0);
});

test('cancel() during a drag calls onCancel once', () => {
  const { target, calls, cancel } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  target.timers.fire();
  cancel();
  cancel();
  assert.equal(calls.cancel, 1);
});

test('cancel() during a pending press clears the timer and calls nothing', () => {
  const { target, calls, cancel } = setup();
  target.fire('pointerdown', { clientX: 0, clientY: 0 });
  cancel();
  assert.equal(target.timers.pending(), false);
  assert.equal(calls.cancel, 0);
  assert.deepEqual(calls.start, []);
});
