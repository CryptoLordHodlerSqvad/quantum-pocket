import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createComptonExplore } from '../../src/ui/ch06-explore.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch06.json', import.meta.url), 'utf8'));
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
    value: '',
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
    getAttribute(name) {
      return this.attributes[name] ?? null;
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
const targetButton = (root, id) => find(root, (node) => node.dataset.target === id);

function start({ onChange = () => {}, sound = { chime: () => {} } } = {}) {
  const explore = createComptonExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange,
    depth: () => 'explorer',
    sound,
  });
  const root = explore.view();
  return { explore, root };
}

test('at start the explore is graphite at 45 with no challenge done', () => {
  const { explore, root } = start();
  const state = explore.state();
  assert.equal(state.target, 'graphite');
  assert.equal(state.angle, 45);
  assert.deepEqual(state.challenges, []);
  const value = byId(root, 'explore-value');
  assert.equal(value.textContent, `ch06.shiftValue${JSON.stringify({ angle: 45, shift: '0.71', line: '71.51' })}`);
});

test('five target buttons, graphite pressed', () => {
  const { root } = start();
  const targets = find(root, (node) => node.id === 'explore-targets');
  assert.equal(targets.children.length, 5);
  assert.equal(targetButton(root, 'graphite').attributes['aria-pressed'], 'true');
  assert.equal(targetButton(root, 'lead').attributes['aria-pressed'], 'false');
});

test('the angle range runs from 0 to 180 in steps of 15', () => {
  const { root } = start();
  const range = byId(root, 'explore-angle');
  assert.equal(range.min, '0');
  assert.equal(range.max, '180');
  assert.equal(range.step, '15');
});

test('three taps on larger reach 90 and complete right-angle with one chime', () => {
  let chimes = 0;
  const { explore, root } = start({ sound: { chime: () => { chimes += 1; } } });
  const larger = byId(root, 'explore-larger');
  for (let i = 0; i < 3; i += 1) larger.click();
  const state = explore.state();
  assert.equal(state.angle, 90);
  assert.ok(state.challenges.includes('right-angle'));
  assert.equal(chimes, 1);
});

test('a tap on lead adds the heavy challenge', () => {
  const { explore, root } = start();
  targetButton(root, 'lead').click();
  assert.equal(explore.state().target, 'lead');
  assert.deepEqual(explore.state().challenges, []);
  for (let i = 0; i < 3; i += 1) byId(root, 'explore-larger').click();
  assert.ok(explore.state().challenges.includes('heavy'));
});

test('six more taps reach 180 and complete double; a seventh keeps 180', () => {
  const { explore, root } = start();
  const larger = byId(root, 'explore-larger');
  for (let i = 0; i < 9; i += 1) larger.click();
  assert.equal(explore.state().angle, 180);
  assert.ok(explore.state().challenges.includes('double'));
  larger.click();
  assert.equal(explore.state().angle, 180);
});

test('taps on smaller stop at 0', () => {
  const { explore, root } = start();
  const smaller = byId(root, 'explore-smaller');
  for (let i = 0; i < 5; i += 1) smaller.click();
  assert.equal(explore.state().angle, 0);
});

test('at 135 the line is the same for graphite and lead, the unshifted weight differs', () => {
  const { explore, root } = start();
  for (let i = 0; i < 6; i += 1) byId(root, 'explore-larger').click();
  const graphite = explore.state();
  targetButton(root, 'lead').click();
  const lead = explore.state();
  assert.equal(graphite.angle, 135);
  assert.equal(lead.line, graphite.line);
  assert.notEqual(lead.unshifted, graphite.unshifted);
});

test('snapshot lists the done ids in data order and restore keeps only known ones', () => {
  const first = start();
  for (let i = 0; i < 9; i += 1) byId(first.root, 'explore-larger').click();
  const snapshot = first.explore.snapshot();
  assert.deepEqual(snapshot.challenges, ['right-angle', 'double']);

  const second = start();
  second.explore.restore({ challenges: ['double', 'nope'] });
  assert.deepEqual(second.explore.state().challenges, ['double']);
});

test('onChange is called on every tap', () => {
  let changes = 0;
  const { root } = start({ onChange: () => { changes += 1; } });
  byId(root, 'explore-larger').click();
  byId(root, 'explore-smaller').click();
  targetButton(root, 'copper').click();
  assert.equal(changes, 3);
});
