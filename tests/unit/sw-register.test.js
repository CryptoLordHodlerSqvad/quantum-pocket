import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerServiceWorker } from '../../src/sw/register.js';

function fakeDoc(visibilityState) {
  const listeners = [];
  return {
    visibilityState,
    addEventListener(type, fn) {
      if (type === 'visibilitychange') listeners.push(fn);
    },
    fire(state) {
      this.visibilityState = state;
      for (const fn of listeners) fn();
    },
  };
}

function fakeNav(register) {
  const calls = [];
  return {
    calls,
    serviceWorker: {
      register(...args) {
        calls.push(args);
        return register();
      },
    },
  };
}

test('no serviceWorker support returns null and calls nothing', () => {
  const doc = fakeDoc('visible');
  assert.equal(registerServiceWorker({}, doc), null);
});

test('registration resolves: registers ./sw.js, updates on open and on becoming visible', async () => {
  let updates = 0;
  const reg = { update: () => updates++ };
  const nav = fakeNav(() => Promise.resolve(reg));
  const doc = fakeDoc('visible');
  await registerServiceWorker(nav, doc);
  assert.deepEqual(nav.calls, [['./sw.js', { scope: './' }]]);
  assert.equal(updates, 1);
  doc.fire('hidden');
  assert.equal(updates, 1);
  doc.fire('visible');
  assert.equal(updates, 2);
});

test('rejected registration resolves without throwing', async () => {
  const nav = fakeNav(() => Promise.reject(new Error('no sw.js')));
  await assert.doesNotReject(registerServiceWorker(nav, fakeDoc('visible')));
});

test('offline update rejections are handled on open and on becoming visible', async () => {
  const unhandled = [];
  const onUnhandled = (reason) => unhandled.push(reason);
  const reg = { update: () => Promise.reject(new Error('offline')) };
  const nav = fakeNav(() => Promise.resolve(reg));
  const doc = fakeDoc('visible');
  process.on('unhandledRejection', onUnhandled);
  try {
    await registerServiceWorker(nav, doc);
    doc.fire('hidden');
    doc.fire('visible');
    await new Promise((resolve) => setImmediate(resolve));
  } finally {
    process.off('unhandledRejection', onUnhandled);
  }
  assert.deepEqual(unhandled, []);
});
