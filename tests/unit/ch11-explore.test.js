import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createInterferometerExplore } from '../../src/ui/ch11-explore.js';
import { armPath, armsDrawing } from '../../src/ui/ch11-drawing.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch11.json', import.meta.url), 'utf8'));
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
    querySelector() { return collect(this, (node) => node.attributes.class === 'ch11-arm b')[0]; },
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
const itemOf = (root, id) => collect(root, (node) => node.dataset.challenge === id)[0];

function start() {
  const calls = { changes: 0, chimes: 0 };
  const explore = createInterferometerExplore({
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

test('the arm path is the upright double arrow and rotates with the angle', () => {
  assert.equal(armPath(0), 'M60.0 104.0L60.0 16.0M66.0 26.0L60.0 16.0L54.0 26.0M66.0 94.0L60.0 104.0L54.0 94.0');
  assert.ok(armPath(90).startsWith('M16.0 60.0L104.0 60.0'));
});

test('the arms drawing is hidden from assistive tech and holds both arms and the centre', () => {
  const svg = armsDrawing(fakeDocument(), 30);
  assert.equal(svg.attributes['aria-hidden'], 'true');
  const arms = collect(svg, (node) => node.tag === 'path');
  assert.equal(arms.length, 2);
  assert.equal(arms[0].attributes.class, 'ch11-arm a');
  assert.equal(arms[1].attributes.class, 'ch11-arm b');
  assert.equal(arms[1].attributes.d, armPath(30));
});

test('the view starts at angle 0 with the plate, values, guess and no challenge done', () => {
  const { explore, root } = start();
  const box = byId(root, 'explore-box');
  assert.equal(box.className, 'ch11-box');
  assert.equal(byId(root, 'ch11-plate').textContent, 'ch11.explore.plate{"angle":0}');
  assert.equal(
    byId(root, 'explore-value').textContent,
    'ch11.explore.value{"v":"1.00","d":"0.00","sum":"1.00"}',
  );
  assert.equal(byId(root, 'ch11-guess').textContent, 'ch11.explore.guess{"percent":50}');
  assert.equal(
    byId(root, 'explore-angle').attributes['aria-valuetext'],
    'ch11.explore.angleText{"count":0}',
  );
  assert.equal(
    collect(root, (node) => node.tag === 'li' && node.classList.contains('done')).length,
    0,
  );
  const state = explore.state();
  assert.equal(state.angle, 0);
  assert.equal(state.V, 1);
  assert.equal(state.D, 0);
  assert.equal(state.L, 0.5);
  assert.deepEqual(state.challenges, []);
});

test('an input at 45 redraws the values, the arm and both curves, and calls onChange once', () => {
  const { root, calls } = start();
  const angle = byId(root, 'explore-angle');
  angle.input('45');
  assert.equal(
    byId(root, 'explore-value').textContent,
    'ch11.explore.value{"v":"0.71","d":"0.71","sum":"1.00"}',
  );
  assert.equal(byId(root, 'ch11-guess').textContent, 'ch11.explore.guess{"percent":85}');
  const arm = collect(byId(root, 'explore-drawing'), (node) => node.attributes.class === 'ch11-arm b')[0];
  assert.equal(arm.attributes.d, armPath(45));
  for (const id of ['p-1', 'p-2']) {
    const curve = collect(root, (node) => node.attributes['data-curve'] === id)[0];
    assert.equal(curve.attributes.points.split(' ').length, 97);
  }
  assert.equal(calls.changes, 1);
  angle.input('45');
  assert.equal(calls.changes, 1);
});

test('the more button steps to 60 and marks half; 30 and 90 mark the other two', () => {
  const { explore, root, calls } = start();
  byId(root, 'explore-angle').input('59');
  byId(root, 'explore-angle-more').click();
  assert.equal(explore.state().angle, 60);
  assert.ok(itemOf(root, 'half').classList.contains('done'));
  assert.equal(calls.chimes, 1);

  byId(root, 'explore-angle').input('30');
  assert.ok(itemOf(root, 'three-in-four').classList.contains('done'));
  byId(root, 'explore-angle').input('90');
  assert.ok(itemOf(root, 'dark').classList.contains('done'));
  assert.deepEqual(explore.state().challenges, ['half', 'three-in-four', 'dark']);
  assert.deepEqual(explore.snapshot(), {
    temperature: null,
    challenges: ['half', 'three-in-four', 'dark'],
  });
});

test('restore keeps only the known challenges and the view shows them done', () => {
  const second = createInterferometerExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange: () => {},
    depth: () => 'explorer',
    sound: {},
  });
  second.restore({ challenges: ['dark', 'nope'] });
  const shown = second.view();
  assert.deepEqual(second.state().challenges, ['dark']);
  assert.ok(itemOf(shown, 'dark').classList.contains('done'));
  assert.ok(!itemOf(shown, 'half').classList.contains('done'));
});
