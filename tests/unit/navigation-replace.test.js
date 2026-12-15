import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNavigator } from '../../src/ui/navigation.js';

function fakeWindow({ replaceThrows = false } = {}) {
  const calls = [];
  const win = {
    history: {
      replaceState: (state, title) => {
        if (replaceThrows) throw new Error('SecurityError');
        calls.push(['replaceState', state, title]);
      },
      pushState: (state, title) => calls.push(['pushState', state, title]),
      back: () => calls.push(['back']),
    },
    addEventListener: () => {},
  };
  return { win, calls };
}

test('replace swaps the current entry for the given state', () => {
  const { win, calls } = fakeWindow();
  const navigator = createNavigator({ win, onState: () => {} });
  navigator.replace({ screen: 'shell', resume: 'chapter' });
  assert.deepEqual(calls, [['replaceState', { screen: 'shell', resume: 'chapter' }, '']]);
});

test('a replaceState that throws does not escape replace', () => {
  const { win } = fakeWindow({ replaceThrows: true });
  const navigator = createNavigator({ win, onState: () => {} });
  assert.doesNotThrow(() => navigator.replace({ screen: 'shell' }));
});
