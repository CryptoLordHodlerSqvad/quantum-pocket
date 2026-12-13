import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLevelsExplore } from '../../src/ui/ch04-explore.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch04.json', import.meta.url), 'utf8'));
const visible = [400, 700];
const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function fakeElement(tag) {
  const classes = new Set();
  const listeners = new Map();
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    dataset: {},
    style: {},
    hidden: false,
    classList: {
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      },
      contains: (name) => classes.has(name),
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    setAttributeNS(_ns, name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      this.children = nodes;
    },
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    click() {
      listeners.get('click')?.();
    },
  };
}

function fakeDocument() {
  return {
    documentElement: { lang: 'en' },
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
}

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.children) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

const byId = (root, id) => find(root, (node) => node.id === id);

function start() {
  const explore = createLevelsExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange: () => {},
    depth: () => 'explorer',
    sound: {},
    visible,
  });
  const root = explore.view();
  return { explore, root };
}

test('at start the explore shows Balmer from level 3 to level 2 as visible', () => {
  const { explore } = start();
  const state = explore.state();
  assert.equal(state.series, 'balmer');
  assert.equal(state.lower, 2);
  assert.equal(state.upper, 3);
  assert.equal(state.region, 'visible');
  assert.deepEqual(state.seen, ['2-3']);
});

test('raising the starting level to 6 completes the visible challenge, 7 is ultraviolet', () => {
  const { explore, root } = start();
  const higher = byId(root, 'explore-higher');
  for (let i = 0; i < 3; i += 1) higher.click();
  assert.equal(explore.state().upper, 6);
  assert.ok(explore.state().challenges.includes('visible'));
  higher.click();
  const state = explore.state();
  assert.equal(state.upper, 7);
  assert.equal(state.region, 'ultraviolet');
  assert.ok(state.challenges.includes('ultraviolet'));
});

test('the paschen series lifts the starting level and is infrared', () => {
  const { explore, root } = start();
  find(root, (node) => node.dataset.series === 'paschen').click();
  const state = explore.state();
  assert.equal(state.lower, 3);
  assert.equal(state.upper, 4);
  assert.equal(state.region, 'infrared');
});

test('the lyman series is ultraviolet', () => {
  const { explore, root } = start();
  find(root, (node) => node.dataset.series === 'lyman').click();
  const state = explore.state();
  assert.equal(state.lower, 1);
  assert.equal(state.region, 'ultraviolet');
});

test('snapshot keeps the done challenges and restore brings them back', () => {
  const first = start();
  const higher = byId(first.root, 'explore-higher');
  for (let i = 0; i < 3; i += 1) higher.click();
  const snapshot = first.explore.snapshot();
  assert.ok(snapshot.challenges.includes('visible'));

  const second = createLevelsExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange: () => {},
    depth: () => 'explorer',
    sound: {},
    visible,
  });
  second.restore(snapshot);
  assert.deepEqual(second.state().challenges, snapshot.challenges);
});

test('the root holds the Franck and Hertz entry', () => {
  const { root } = start();
  assert.ok(find(root, (node) => node.className === 'explore-franck-hertz'));
});

test('the colour square is a small swatch and the old furnace disc is gone', () => {
  const { root } = start();
  const swatch = byId(root, 'ch04-colour');
  assert.ok(swatch);
  assert.equal(swatch.className, 'ch04-swatch');
  assert.equal(byId(root, 'explore-colour'), null);
});

test('the explore box holds only the drawing', () => {
  const { root } = start();
  const box = byId(root, 'explore-box');
  assert.equal(box.children.length, 1);
  assert.equal(box.children[0].id, 'explore-drawing');
});

test('the readout sits right after the box and holds the value and the region', () => {
  const { root } = start();
  const box = byId(root, 'explore-box');
  const readout = root.children[root.children.indexOf(box) + 1];
  assert.equal(readout.className, 'ch04-readout');
  assert.ok(byId(readout, 'explore-value'));
  assert.ok(byId(readout, 'explore-region'));
});

test('the swatch shows for a visible line and the region text for an invisible one', () => {
  const { root } = start();
  assert.equal(byId(root, 'ch04-colour').hidden, false);
  assert.equal(byId(root, 'explore-region').hidden, true);
  find(root, (node) => node.dataset.series === 'lyman').click();
  assert.equal(byId(root, 'ch04-colour').hidden, true);
  assert.equal(byId(root, 'explore-region').hidden, false);
});
