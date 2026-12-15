import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNavigator } from '../../src/ui/navigation.js';

function fakeWindow({ pushThrows = false } = {}) {
  const calls = [];
  const listeners = {};
  const win = {
    history: {
      replaceState: (state, title) => calls.push(['replaceState', state, title]),
      pushState: (state, title) => {
        if (pushThrows) throw new Error('SecurityError');
        calls.push(['pushState', state, title]);
      },
      back: () => calls.push(['back']),
    },
    addEventListener: (type, listener) => {
      listeners[type] = listener;
    },
  };
  return { win, calls, listeners };
}

test('start replaces the current entry and listens for popstate', () => {
  const { win, calls, listeners } = fakeWindow();
  const received = [];
  const navigator = createNavigator({ win, onState: (state) => received.push(state) });
  navigator.start({ screen: 'shell' });
  assert.deepEqual(calls, [['replaceState', { screen: 'shell' }, '']]);
  listeners.popstate({ state: { screen: 'lab' } });
  assert.deepEqual(received, [{ screen: 'lab' }]);
});

test('push records a new entry and back delegates to history', () => {
  const { win, calls } = fakeWindow();
  const navigator = createNavigator({ win, onState: () => {} });
  navigator.push({ screen: 'qubit' });
  navigator.back();
  assert.deepEqual(calls, [
    ['pushState', { screen: 'qubit' }, ''],
    ['back'],
  ]);
});

test('a pushState that throws does not escape push', () => {
  const { win } = fakeWindow({ pushThrows: true });
  const navigator = createNavigator({ win, onState: () => {} });
  assert.doesNotThrow(() => navigator.push({ screen: 'chapter' }));
});

test('a popstate with null state dispatches the shell state', () => {
  const { win, listeners } = fakeWindow();
  const received = [];
  const navigator = createNavigator({ win, onState: (state) => received.push(state) });
  navigator.start({ screen: 'shell' });
  listeners.popstate({ state: null });
  assert.deepEqual(received, [{ screen: 'shell' }]);
});
