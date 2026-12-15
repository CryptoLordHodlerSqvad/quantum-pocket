import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMagnetsExplore } from '../../src/ui/ch05-explore.js';
import { chainSvg } from '../../src/ui/ch05-chain.js';
import { chainSplits } from '../../src/chapters/ch05-explore.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch05.json', import.meta.url), 'utf8'));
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

function collect(node, predicate, found = []) {
  if (predicate(node)) found.push(node);
  for (const child of node.children) collect(child, predicate, found);
  return found;
}

const byId = (root, id) => collect(root, (node) => node.id === id)[0];
const magnetButton = (root, id) =>
  collect(root, (node) => node.tag === 'button' && node.dataset.magnet === id)[0];
const ofClass = (root, className) =>
  collect(root, (node) => node.attributes.class === className);

function start() {
  const calls = { changes: 0, chimes: 0 };
  const explore = createMagnetsExplore({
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

test('at start the row holds one vertical magnet and the last split is even', () => {
  const { explore, root } = start();
  assert.deepEqual(explore.state().magnets, ['z']);
  assert.equal(
    byId(root, 'explore-value').textContent,
    'ch05.explore.last.z{"plus":"50%","minus":"50%"}',
  );
  assert.equal(byId(root, 'ch05-remove').attributes['aria-disabled'], 'true');
  assert.equal(ofClass(byId(root, 'explore-drawing'), 'ch05-magnet').length, 1);
});

test('adding a horizontal magnet after the vertical one completes the z-then-x challenge', () => {
  const { explore, root, calls } = start();
  magnetButton(root, 'x').click();
  const state = explore.state();
  assert.deepEqual(state.magnets, ['z', 'x']);
  assert.deepEqual(state.challenges, ['z-then-x']);
  assert.equal(
    byId(root, 'explore-value').textContent,
    'ch05.explore.last.x{"plus":"50%","minus":"50%"}',
  );
  assert.equal(calls.changes, 1);
  assert.equal(calls.chimes, 1);
});

test('a row of three magnets disables adding, and a tap on x changes nothing', () => {
  const { explore, root, calls } = start();
  magnetButton(root, 'x').click();
  magnetButton(root, 'z').click();
  assert.deepEqual(explore.state().magnets, ['z', 'x', 'z']);
  assert.ok(explore.state().challenges.includes('z-x-z'));
  assert.equal(magnetButton(root, 'x').attributes['aria-disabled'], 'true');
  assert.equal(magnetButton(root, 'z').attributes['aria-disabled'], 'true');
  const changes = calls.changes;
  magnetButton(root, 'x').click();
  assert.deepEqual(explore.state().magnets, ['z', 'x', 'z']);
  assert.equal(calls.changes, changes);
});

test('removing the last magnet twice leaves one, and the next z is a same-magnet chain', () => {
  const { explore, root } = start();
  magnetButton(root, 'x').click();
  magnetButton(root, 'z').click();
  byId(root, 'ch05-remove').click();
  byId(root, 'ch05-remove').click();
  assert.deepEqual(explore.state().magnets, ['z']);
  magnetButton(root, 'z').click();
  const state = explore.state();
  assert.deepEqual(state.magnets, ['z', 'z']);
  assert.ok(state.challenges.includes('z-then-z'));
  assert.equal(
    byId(root, 'explore-value').textContent,
    'ch05.explore.last.z{"plus":"100%","minus":"0%"}',
  );
});

test('snapshot lists the done challenges and restore brings them back, ignoring unknown ids', () => {
  const first = start();
  magnetButton(first.root, 'x').click();
  const snapshot = first.explore.snapshot();
  assert.deepEqual(snapshot.challenges, ['z-then-x']);

  const second = createMagnetsExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange: () => {},
    depth: () => 'explorer',
    sound: {},
  });
  second.restore({ challenges: [...snapshot.challenges, 'unknown'] });
  second.view();
  assert.deepEqual(second.state().challenges, snapshot.challenges);
});

test('the chain of z then x has two magnets, one stop and four labels', () => {
  const svg = chainSvg(fakeDocument(), chainSplits(chapter, ['z', 'x']), 'en');
  assert.equal(ofClass(svg, 'ch05-magnet').length, 2);
  assert.equal(ofClass(svg, 'ch05-stop').length, 1);
  assert.equal(collect(svg, (node) => node.tag === 'text').length, 4);
});

test('the chain of a single z has no stop', () => {
  const svg = chainSvg(fakeDocument(), chainSplits(chapter, ['z']), 'en');
  assert.equal(ofClass(svg, 'ch05-stop').length, 0);
});

test('the drawing carries no data-magnet, so the selector names only the buttons', () => {
  const svg = chainSvg(fakeDocument(), chainSplits(chapter, ['z', 'x', 'z']), 'en');
  assert.equal(collect(svg, (node) => 'data-magnet' in node.attributes).length, 0);

  const { root } = start();
  const buttons = collect(root, (node) => node.dataset.magnet !== undefined);
  assert.deepEqual(
    buttons.map((node) => node.dataset.magnet),
    chapter.explore.magnets.map((magnet) => magnet.id),
  );
  assert.ok(buttons.every((node) => node.tag === 'button'));
});
