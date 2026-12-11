import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createIdleTimer } from '../../src/ui/idle-timer.js';
import { isManualTime, useManualTime } from '../../src/ui/chapter-clock.js';

function fakeTimers() {
  const callbacks = [];
  const cleared = [];
  const setTimer = (callback) => {
    callbacks.push(callback);
    return callbacks.length;
  };
  const clearTimer = (id) => cleared.push(id);
  return { setTimer, clearTimer, callbacks, cleared };
}

test('real time: the stored callback fires onIdle once and disarms', () => {
  const { setTimer, clearTimer, callbacks } = fakeTimers();
  let idle = 0;
  const timer = createIdleTimer({ onIdle: () => (idle += 1), manual: () => false, setTimer, clearTimer });

  timer.arm();
  callbacks[0]();
  assert.equal(idle, 1);
  assert.equal(timer.armed(), false);
});

test('real time: re-arming clears the first timer and stop clears the second', () => {
  const { setTimer, clearTimer, cleared } = fakeTimers();
  const timer = createIdleTimer({ onIdle: () => {}, manual: () => false, setTimer, clearTimer });

  timer.arm();
  timer.arm();
  assert.deepEqual(cleared, [1]);

  timer.stop();
  assert.deepEqual(cleared, [1, 2]);
  assert.equal(timer.armed(), false);
});

test('manual time: the real callback does nothing and advance fires at the delay', () => {
  const { setTimer, clearTimer, callbacks } = fakeTimers();
  let idle = 0;
  const timer = createIdleTimer({ onIdle: () => (idle += 1), manual: () => true, setTimer, clearTimer });

  timer.arm();
  callbacks[0]();
  assert.equal(idle, 0);

  timer.advance(19999);
  assert.equal(idle, 0);
  timer.advance(1);
  assert.equal(idle, 1);
  timer.advance(50000);
  assert.equal(idle, 1);
});

test('manual time: advance does nothing without arm or after stop', () => {
  const { setTimer, clearTimer } = fakeTimers();
  let idle = 0;
  const timer = createIdleTimer({ onIdle: () => (idle += 1), manual: () => true, setTimer, clearTimer });

  timer.advance(30000);
  assert.equal(idle, 0);

  timer.arm();
  timer.stop();
  timer.advance(30000);
  assert.equal(idle, 0);
});

test('onIdle that re-arms lets a second idle period fire again', () => {
  const { setTimer, clearTimer } = fakeTimers();
  let idle = 0;
  const timer = createIdleTimer({
    onIdle: () => {
      idle += 1;
      timer.arm();
    },
    manual: () => true,
    setTimer,
    clearTimer,
  });

  timer.arm();
  timer.advance(20000);
  assert.equal(idle, 1);
  assert.equal(timer.armed(), true);

  timer.advance(20000);
  assert.equal(idle, 2);
});

test('isManualTime is false until useManualTime is called', () => {
  assert.equal(isManualTime(), false);
  useManualTime();
  assert.equal(isManualTime(), true);
});
