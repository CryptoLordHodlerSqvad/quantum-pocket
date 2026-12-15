import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShellMenu } from '../../src/ui/shell-menu.js';

function fakeElement(tag) {
  const listeners = {};
  return {
    tag,
    children: [],
    id: '',
    type: '',
    textContent: '',
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    click() {
      listeners.click();
    },
  };
}

function fakeDocument() {
  const app = fakeElement('div');
  return {
    app,
    createElement: fakeElement,
    getElementById: (id) => (id === 'app' ? app : null),
  };
}

test('createShellMenu appends a nav with one button per entry to the app element', () => {
  const doc = fakeDocument();
  const nav = createShellMenu(doc, [
    { id: 'first-entry', label: 'One', onClick: () => {} },
    { id: 'second-entry', label: 'Two', onClick: () => {} },
  ]);
  assert.equal(nav.tag, 'nav');
  assert.equal(nav.id, 'shell-menu');
  assert.deepEqual(doc.app.children, [nav]);
  assert.deepEqual(
    nav.children.map((b) => [b.tag, b.id, b.type, b.textContent]),
    [
      ['button', 'first-entry', 'button', 'One'],
      ['button', 'second-entry', 'button', 'Two'],
    ],
  );
});

test('clicking a menu button calls only its onClick', () => {
  const doc = fakeDocument();
  const calls = [];
  const nav = createShellMenu(doc, [
    { id: 'first-entry', label: 'One', onClick: () => calls.push('first') },
    { id: 'second-entry', label: 'Two', onClick: () => calls.push('second') },
  ]);
  nav.children[1].click();
  assert.deepEqual(calls, ['second']);
});
