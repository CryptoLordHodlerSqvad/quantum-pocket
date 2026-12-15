import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markSlot, railView, drawerView } from '../../src/ui/bench-parts.js';

function fakeNode(tag) {
  const classes = new Set();
  const listeners = [];
  const node = {
    tagName: tag,
    id: '',
    className: '',
    type: '',
    textContent: '',
    dataset: {},
    children: [],
    listeners,
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      toggle: (name, force) => {
        const on = force ?? !classes.has(name);
        if (on) classes.add(name);
        else classes.delete(name);
        return on;
      },
      contains: (name) => classes.has(name),
    },
    attributes: {},
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    getAttribute(name) {
      return this.attributes[name] ?? null;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener(type, handler) {
      listeners.push({ type, handler });
    },
  };
  return node;
}

const doc = { createElement: fakeNode };
const instruments = [
  { id: 'cavity', key: 'k.cavity', slot: 'source' },
  { id: 'thermopile', key: 'k.thermopile', slot: 'detector' },
];
const nameOf = (item) => item.key;
const slotName = (slot) => 'S:' + slot;
const t = (key) => key;
const spans = (node) => node.children.filter((child) => child.tagName === 'span');

test('markSlot lights the slot the picked instrument fits and disables the rest', () => {
  const source = fakeNode('button');
  const detector = fakeNode('button');
  markSlot(source, instruments[0], 'source');
  markSlot(detector, instruments[0], 'detector');
  assert.equal(source.classList.contains('lit'), true);
  assert.equal(source.classList.contains('disabled'), false);
  assert.equal(detector.classList.contains('disabled'), true);
  assert.equal(detector.classList.contains('lit'), false);
});

test('markSlot with nothing picked sets neither class', () => {
  const node = fakeNode('button');
  markSlot(node, null, 'source');
  assert.equal(node.classList.contains('lit'), false);
  assert.equal(node.classList.contains('disabled'), false);
});

test('railView builds one slot button per used slot and forwards clicks', () => {
  const picked = [];
  const list = railView({
    doc,
    instruments,
    bench: { source: 'cavity' },
    picked: null,
    nameOf,
    slotName,
    onSlot: (slot) => picked.push(slot),
  });
  assert.equal(list.id, 'bench-rail');
  assert.equal(list.children.length, 2);
  const [first, second] = list.children.map((item) => item.children[0]);
  assert.equal(first.dataset.slot, 'source');
  assert.equal(spans(first)[0].textContent, 'k.cavity');
  assert.equal(spans(first)[1].textContent, 'S:source');
  assert.equal(spans(second)[0].textContent, '');
  first.listeners[0].handler();
  assert.deepEqual(picked, ['source']);
});

test('drawerView builds one tool per instrument and marks mounted ones', () => {
  const picked = [];
  const drawer = drawerView({
    doc,
    t,
    instruments,
    bench: { source: 'cavity' },
    selected: 'thermopile',
    hinted: null,
    nameOf,
    onTool: (id) => picked.push(id),
  });
  assert.equal(drawer.id, 'bench-drawer');
  assert.equal(drawer.children.length, 2);
  const [cavity, thermopile] = drawer.children;
  assert.equal(cavity.classList.contains('mounted'), true);
  assert.equal(spans(cavity)[1].textContent, 'bench.mounted');
  assert.equal(thermopile.attributes['aria-pressed'], 'true');
  assert.equal(thermopile.classList.contains('mounted'), false);
  cavity.listeners[0].handler();
  assert.deepEqual(picked, ['cavity']);
});
