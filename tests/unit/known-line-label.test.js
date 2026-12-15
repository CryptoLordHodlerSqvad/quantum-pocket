import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knownLines } from '../../src/ui/known-line.js';

function fakeElement(tag) {
  const listeners = {};
  return {
    tag,
    children: [],
    className: '',
    textContent: '',
    ariaLabel: '',
    dataset: {},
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

const doc = {
  createElement: fakeElement,
  createTextNode: (text) => ({ text }),
};
const t = (key, o) => key + JSON.stringify(o?.params ?? {});

test('the known link is named by its chapter title and keeps its visible text', () => {
  const [line] = knownLines({
    doc,
    t,
    missing: [{ chapter: 'ch01', key: 'ch04.known.ch01' }],
    onOpen: () => {},
  });
  const [link] = line.children.slice(1);
  assert.equal(link.ariaLabel, 'intro.knownOpen{"title":"ch01.title{}"}');
  assert.ok(link.ariaLabel.includes(link.textContent));
});
