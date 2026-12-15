import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFrameLoop, useManualTime } from '../../src/ui/chapter-clock.js';

function fakeRaf() {
  const calls = [];
  const raf = (callback) => {
    calls.push(callback);
    return calls.length;
  };
  return { raf, calls };
}

test('schedule requests one frame and tick steps with the time between frames', () => {
  const { raf, calls } = fakeRaf();
  const steps = [];
  const loop = createFrameLoop({ step: (ms) => steps.push(ms), running: () => true, raf });

  loop.schedule();
  loop.schedule();
  assert.equal(calls.length, 1);

  calls[0](1000);
  assert.deepEqual(steps, [0]);
  loop.schedule();
  calls[1](1250);
  assert.deepEqual(steps, [0, 250]);
});

test('after useManualTime, schedule requests nothing and a pending tick does not step', () => {
  const { raf, calls } = fakeRaf();
  const steps = [];
  const loop = createFrameLoop({ step: (ms) => steps.push(ms), running: () => true, raf });

  loop.schedule();
  assert.equal(calls.length, 1);

  useManualTime();
  loop.schedule();
  assert.equal(calls.length, 1);

  calls[0](500);
  assert.deepEqual(steps, []);
});
