import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dismissBoot } from '../../src/ui/boot.js';

function fakeDoc({ withBoot = true, motion } = {}) {
  const classes = new Set();
  const boot = {
    removed: 0,
    classList: {
      add: (name) => classes.add(name),
      contains: (name) => classes.has(name),
    },
    remove() {
      this.removed += 1;
    },
  };
  const documentElement = { dataset: motion ? { motion } : {} };
  const doc = {
    documentElement,
    getElementById: (id) => (withBoot && id === 'boot' ? boot : null),
  };
  return { doc, boot };
}

function fakeTimer() {
  const calls = [];
  const setTimer = (fn, ms) => calls.push([fn, ms]);
  return { calls, setTimer };
}

test('dismissBoot does nothing and does not throw when there is no boot element', () => {
  const { doc } = fakeDoc({ withBoot: false });
  const timer = fakeTimer();
  assert.doesNotThrow(() => dismissBoot(doc, timer.setTimer));
  assert.equal(timer.calls.length, 0);
});

test('dismissBoot fades the boot element and removes it after 160 ms when motion is not reduced', () => {
  const { doc, boot } = fakeDoc();
  const timer = fakeTimer();
  dismissBoot(doc, timer.setTimer);
  assert.equal(boot.classList.contains('leaving'), true);
  assert.equal(timer.calls.length, 1);
  assert.equal(timer.calls[0][1], 160);
  assert.equal(boot.removed, 0);
  timer.calls[0][0]();
  assert.equal(boot.removed, 1);
});

test('dismissBoot removes the boot element at once when motion is reduced', () => {
  const { doc, boot } = fakeDoc({ motion: 'reduce' });
  const timer = fakeTimer();
  dismissBoot(doc, timer.setTimer);
  assert.equal(boot.removed, 1);
  assert.equal(timer.calls.length, 0);
});

test('dismissBoot does nothing on a second call while the boot element is leaving', () => {
  const { doc } = fakeDoc();
  const timer = fakeTimer();
  dismissBoot(doc, timer.setTimer);
  dismissBoot(doc, timer.setTimer);
  assert.equal(timer.calls.length, 1);
});
