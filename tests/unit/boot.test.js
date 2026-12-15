import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dismissBoot, declareFonts } from '../../src/ui/boot.js';

function fakeFontDoc({ withTemplate = true } = {}) {
  const head = { appended: [] };
  head.append = (node) => head.appended.push(node);
  let attached = withTemplate;
  const template = {
    removed: 0,
    content: { cloneNode: () => ({ clone: true }) },
    remove() {
      this.removed += 1;
      attached = false;
    },
  };
  const doc = {
    head,
    getElementById: (id) => (attached && id === 'font-faces' ? template : null),
  };
  return { doc, head, template };
}

test('declareFonts appends the font faces to head once and removes the template', () => {
  const { doc, head, template } = fakeFontDoc();
  declareFonts(doc);
  assert.deepEqual(head.appended, [{ clone: true }]);
  assert.equal(template.removed, 1);
});

test('declareFonts adds nothing on a second call', () => {
  const { doc, head } = fakeFontDoc();
  declareFonts(doc);
  declareFonts(doc);
  assert.equal(head.appended.length, 1);
});

test('declareFonts leaves a document without the template unchanged', () => {
  const { doc, head } = fakeFontDoc({ withTemplate: false });
  assert.doesNotThrow(() => declareFonts(doc));
  assert.equal(head.appended.length, 0);
});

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
