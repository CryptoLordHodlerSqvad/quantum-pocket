import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enablePressedState } from '../../src/ui/press.js';
import { createShell } from '../../src/ui/shell.js';

function recordingDocument() {
  const listeners = [];
  const elements = {
    scene: { id: 'scene' },
    'main-action': { id: 'main-action', hidden: true, textContent: '', onclick: null },
  };
  return {
    listeners,
    getElementById: (id) => elements[id],
    addEventListener(type, fn, options) {
      listeners.push({ type, fn, options });
    },
  };
}

test('enablePressedState registers one passive touchstart listener', () => {
  const doc = recordingDocument();
  enablePressedState(doc);
  assert.equal(doc.listeners.length, 1);
  assert.equal(doc.listeners[0].type, 'touchstart');
  assert.deepEqual(doc.listeners[0].options, { passive: true });
});

test('the touchstart listener does not call preventDefault', () => {
  const doc = recordingDocument();
  enablePressedState(doc);
  const event = {
    preventDefault() {
      throw new Error('preventDefault must not be called');
    },
  };
  assert.equal(doc.listeners[0].fn(event), undefined);
});

test('createShell registers the pressed-state listener once', () => {
  const doc = recordingDocument();
  createShell(doc);
  assert.equal(doc.listeners.filter((l) => l.type === 'touchstart').length, 1);
});
