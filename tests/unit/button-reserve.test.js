import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trackButtonHeight } from '../../src/ui/button-reserve.js';

class FakeObserver {
  constructor(callback) {
    this.callback = callback;
    this.target = null;
  }
  observe(element) {
    this.target = element;
  }
}

function setup(height) {
  const calls = [];
  const button = { getBoundingClientRect: () => ({ height }) };
  const root = { style: { setProperty: (name, value) => calls.push([name, value]) } };
  const observer = trackButtonHeight(button, root, FakeObserver);
  return { button, observer, calls };
}

test('the button is observed', () => {
  const { button, observer } = setup(0);
  assert.equal(observer.target, button);
});

test('callback sets --main-action-h to the rounded-up button height', () => {
  const { observer, calls } = setup(87.2);
  observer.callback();
  assert.deepEqual(calls, [['--main-action-h', '88px']]);
});

test('callback with a zero height keeps the last value', () => {
  const { observer, calls } = setup(0);
  observer.callback();
  assert.deepEqual(calls, []);
});
