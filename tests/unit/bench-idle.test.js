import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markIdle } from '../../src/ui/bench-parts.js';

function fakeNode(slot) {
  const classes = new Set();
  return {
    dataset: { slot },
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
    },
  };
}

function fakeRoot(slots) {
  const nodes = slots.map(fakeNode);
  const root = {
    reads: 0,
    nodes,
    querySelectorAll: (selector) => (selector === '.bench-slot' ? nodes : []),
  };
  Object.defineProperty(root, 'offsetWidth', {
    get() {
      root.reads += 1;
      return 0;
    },
  });
  return root;
}

test('markIdle marks only eligible slots and reads layout once', () => {
  const root = fakeRoot(['source', 'detector']);
  markIdle(root, true, (s) => s === 'source');
  const [source, detector] = root.nodes;
  assert.equal(source.classList.contains('idle-hint'), true);
  assert.equal(detector.classList.contains('idle-hint'), false);
  assert.equal(root.reads, 1);
});

test('markIdle off clears every mark without reading layout again', () => {
  const root = fakeRoot(['source', 'detector']);
  markIdle(root, true, () => true);
  const readsBefore = root.reads;
  markIdle(root, false, () => true);
  assert.equal(root.nodes.some((n) => n.classList.contains('idle-hint')), false);
  assert.equal(root.reads, readsBefore);
});

test('markIdle twice keeps one class per slot', () => {
  const root = fakeRoot(['source', 'detector']);
  markIdle(root, true, () => true);
  markIdle(root, true, () => true);
  assert.equal(root.nodes.every((n) => n.classList.contains('idle-hint')), true);
});
