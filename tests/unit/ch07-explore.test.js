import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSlitExplore } from '../../src/ui/ch07-explore.js';
import { slitDrawing } from '../../src/ui/ch07-slit.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch07.json', import.meta.url), 'utf8'));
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
  const explore = createSlitExplore({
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

test('the view holds both sliders at their start, with the readout and the drawing', () => {
  const { explore, root } = start();
  const voltage = byId(root, 'explore-voltage');
  assert.equal(voltage.min, '20');
  assert.equal(voltage.max, '300');
  assert.equal(voltage.step, '2');
  assert.equal(voltage.value, '54');
  const slit = byId(root, 'explore-slit');
  assert.equal(slit.min, '0.2');
  assert.equal(slit.max, '5');
  assert.equal(slit.step, '0.1');
  assert.equal(slit.value, '1');
  for (const id of [
    'explore-voltage-less',
    'explore-voltage-more',
    'explore-slit-less',
    'explore-slit-more',
    'explore-voltage-label',
    'explore-slit-label',
    'ch07-dots',
    'ch07-axis-label',
  ]) {
    assert.ok(byId(root, id), id);
  }
  assert.equal(
    byId(root, 'explore-value').textContent,
    'ch07.explore.value{"wavelength":"1.67","spread":"0.76"}',
  );
  const dots = collect(byId(root, 'explore-drawing'), (node) => node.tag === 'circle');
  assert.equal(dots.length, 300);
  assert.deepEqual(explore.state().challenges, []);
});

test('two narrower taps mark one-degree, and three more mark halve', () => {
  const { explore, root, calls } = start();
  byId(root, 'explore-slit-less').click();
  byId(root, 'explore-slit-less').click();
  assert.equal(explore.state().sigmaNm, 0.8);
  assert.deepEqual(explore.state().challenges, ['one-degree']);
  assert.equal(calls.chimes, 1);

  for (let i = 0; i < 3; i += 1) byId(root, 'explore-slit-less').click();
  assert.equal(explore.state().sigmaNm, 0.5);
  assert.deepEqual(explore.state().challenges, ['halve', 'one-degree']);
  assert.equal(calls.chimes, 2);
  assert.equal(calls.changes, 5);
  assert.equal(
    byId(root, 'explore-value').textContent,
    'ch07.explore.value{"wavelength":"1.67","spread":"1.52"}',
  );
});

test('wider taps bring the slit back to 1 and the done challenges stay done', () => {
  const { explore, root } = start();
  for (let i = 0; i < 5; i += 1) byId(root, 'explore-slit-less').click();
  for (let i = 0; i < 5; i += 1) byId(root, 'explore-slit-more').click();
  assert.equal(explore.state().sigmaNm, 1);
  assert.deepEqual(explore.state().challenges, ['halve', 'one-degree']);
});

test('216 V with the slit at 1 nm marks shorter-wave; the snapshot lists it', () => {
  const { explore, root } = start();
  byId(root, 'explore-voltage').input('216');
  assert.deepEqual(explore.state().challenges, ['shorter-wave']);
  assert.deepEqual(explore.snapshot(), {
    temperature: null,
    challenges: ['shorter-wave'],
  });
});

test('restore brings back only the known challenges', () => {
  const { explore, root } = start();
  byId(root, 'explore-voltage').input('216');
  const second = createSlitExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange: () => {},
    depth: () => 'explorer',
    sound: {},
  });
  second.restore({ challenges: ['halve', 'nope'] });
  second.view();
  assert.deepEqual(second.state().challenges, ['halve']);
  assert.deepEqual(explore.snapshot().challenges, ['shorter-wave']);
});

test('a tap on the lower voltage at 20 V changes nothing', () => {
  const { explore, root, calls } = start();
  byId(root, 'explore-voltage').input('20');
  const changes = calls.changes;
  byId(root, 'explore-voltage-less').click();
  assert.equal(explore.state().voltage, 20);
  assert.equal(calls.changes, changes);
});

test('the slit drawing places one dot at the centre and five ticks', () => {
  const svg = slitDrawing(fakeDocument(), 'en', 20, [{ x: 0, y: 0.5 }]);
  const dots = collect(svg, (node) => node.tag === 'circle');
  assert.equal(dots.length, 1);
  assert.equal(dots[0].attributes.cx, '160.0');
  assert.equal(dots[0].attributes.cy, '72.0');
  assert.equal(collect(svg, (node) => node.tag === 'text').length, 5);
});

test('the stylesheet gives the explore drawing its own rule and the sliders their buttons', () => {
  const css = readFileSync(new URL('../../css/diffraction.css', import.meta.url), 'utf8');
  assert.ok(css.includes('#explore-box:has(.ch07-drawing)'));
  const sliderRule = css.split('\n').find((line) => line.includes('#ch07-voltage-less'));
  assert.ok(sliderRule.includes('#explore-slit-less'));
});
