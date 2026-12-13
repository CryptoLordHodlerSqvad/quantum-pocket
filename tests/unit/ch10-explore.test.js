import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBellExplore } from '../../src/ui/ch10-explore.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch10.json', import.meta.url), 'utf8'));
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
    setAttribute(name, value) { this.attributes[name] = value; },
    setAttributeNS(_ns, name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    addEventListener(type, listener) { listeners.set(type, listener); },
    click() { listeners.get('click')?.(); },
    input(value) {
      this.value = value;
      listeners.get('input')?.();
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

function collect(node, predicate, found = []) {
  if (predicate(node)) found.push(node);
  for (const child of node.children) collect(child, predicate, found);
  return found;
}

const byId = (root, id) => collect(root, (node) => node.id === id)[0];

function start() {
  const calls = { changes: 0, chimes: 0 };
  const explore = createBellExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange: () => {
      calls.changes += 1;
    },
    depth: () => 'explorer',
    sound: {
      chime: () => {
        calls.chimes += 1;
      },
    },
  });
  const root = explore.view();
  return { explore, root, calls };
}

test('the view opens at a = 0, b = 67.5 with no challenge and the readout lines', () => {
  const { explore, root } = start();
  assert.deepEqual(explore.state(), {
    a: 0,
    b: 67.5,
    S: 0,
    same: 0.1464,
    left: 0.5,
    right: 0.5,
    challenges: [],
    strip: { key: 'explore.challengeOf', challenge: 'same-angle' },
  });
  assert.equal(byId(root, 'explore-value').textContent, 'ch10.explore.s{"s":"0.00"}');
  assert.equal(byId(root, 'ch10-same').textContent, 'ch10.explore.same{"percent":"15"}');
  assert.equal(byId(root, 'ch10-angles').textContent, 'ch10.explore.angles{"a":"0","b":"67.5"}');
  assert.deepEqual(
    root.children.slice(0, 6).map((node) => node.id),
    ['explore-box', 'ch10-settings', 'ch10-angles', 'ch10-same', 'ch10-explore-sides', 'explore-value'],
  );
});

test('three taps on the right less button reach 45, then 22.5, then 0 with the challenges in order', () => {
  const { explore, root, calls } = start();
  const less = () => byId(root, 'explore-right-less').click();
  for (let i = 0; i < 3; i += 1) less();
  assert.equal(explore.state().b, 45);
  assert.deepEqual(explore.state().challenges, ['one-side']);
  assert.equal(calls.chimes, 1);

  for (let i = 0; i < 3; i += 1) less();
  assert.equal(explore.state().b, 22.5);
  assert.ok(Math.abs(explore.state().S - 2.8284) < 1e-4);
  assert.deepEqual(explore.state().challenges, ['one-side', 'beat-wall', 'maximum']);
  assert.equal(calls.chimes, 3);

  for (let i = 0; i < 3; i += 1) less();
  assert.equal(explore.state().b, 0);
  assert.deepEqual(explore.state().challenges, ['same-angle', 'one-side', 'beat-wall', 'maximum']);
  assert.equal(calls.chimes, 4);
});

test('an input on the left range snaps to 7.5 and a tap that leaves the angle changes nothing', () => {
  const { explore, root, calls } = start();
  byId(root, 'explore-left').input('8');
  assert.equal(explore.state().a, 7.5);
  assert.equal(calls.changes, 1);
  byId(root, 'explore-left-less').click();
  byId(root, 'explore-left-less').click();
  assert.equal(explore.state().a, 0);
  assert.equal(calls.changes, 2);
  const changes = calls.changes;
  byId(root, 'explore-left-less').click();
  assert.equal(explore.state().a, 0);
  assert.equal(calls.changes, changes);
});

test('the snapshot lists the done challenges in data order and restore keeps only known ones', () => {
  const { explore, root } = start();
  byId(root, 'explore-right-less').click();
  byId(root, 'explore-right-less').click();
  byId(root, 'explore-right-less').click();
  assert.deepEqual(explore.snapshot(), { temperature: null, challenges: ['one-side'] });
  const fresh = createBellExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange: () => {},
    depth: () => 'explorer',
    sound: {},
  });
  fresh.restore({ challenges: ['maximum', 'unknown'] });
  fresh.view();
  assert.deepEqual(fresh.state().challenges, ['maximum']);
});
