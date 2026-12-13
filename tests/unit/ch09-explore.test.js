import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTrackExplore } from '../../src/ui/ch09-explore.js';
import { createExploreStrip } from '../../src/ui/explore-strip.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch09.json', import.meta.url), 'utf8'));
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
    documentElement: { lang: 'en-US' },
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
const particleButton = (root, id) => collect(root, (node) => node.dataset.particle === id)[0];

function start() {
  const calls = { changes: 0, chimes: 0 };
  const explore = createTrackExplore({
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

test('the view opens on a positron at 15 000 G and 22.5 MeV/c, with the track and no plate', () => {
  const { explore, root } = start();
  const state = explore.state();
  assert.equal(state.particle, 'positron');
  assert.equal(state.fieldGauss, 15000);
  assert.equal(state.momentum, 22.5);
  assert.equal(state.stops, false);
  assert.deepEqual(state.challenges, []);
  assert.equal(
    byId(root, 'explore-value').textContent,
    'ch09.explore.value{"radius":"5.0","kinetic":"21.99"}',
  );
  assert.equal(byId(root, 'ch09-explore-end').textContent, t('ch09.explore.leaves'));
  const track = collect(root, (node) => node.tag === 'polyline' && node.attributes['data-line'] === 'track');
  assert.equal(track.length, 1);
  assert.equal(track[0].attributes.class, 'ch09-track');
  assert.equal(collect(root, (node) => node.tag === 'rect').length, 0);
  assert.equal(particleButton(root, 'positron').attributes['aria-pressed'], 'true');
  assert.equal(particleButton(root, 'proton').attributes['aria-pressed'], 'false');
});

test('a tap on the proton stops the track at its range and changes the readout', () => {
  const { explore, root, calls } = start();
  particleButton(root, 'proton').click();
  const state = explore.state();
  assert.equal(state.particle, 'proton');
  assert.equal(state.stops, true);
  assert.equal(byId(root, 'ch09-explore-end').textContent, 'ch09.explore.stops{"range":"0.38"}');
  assert.match(byId(root, 'explore-value').textContent, /"kinetic":"0.27"/);
  assert.equal(particleButton(root, 'proton').attributes['aria-pressed'], 'true');
  assert.equal(calls.changes, 1);
});

test('eight weaker taps from 15 000 G reach 11 000 G', () => {
  const { explore, root } = start();
  particleButton(root, 'positron').click();
  for (let i = 0; i < 8; i += 1) byId(root, 'explore-field-less').click();
  assert.equal(explore.state().fieldGauss, 11000);
});

test('the field at 7 500 G marks half-field, the strip names it and its item is done', () => {
  const { explore, root, calls } = start();
  byId(root, 'explore-field').input(7500);
  assert.deepEqual(explore.state().challenges, ['half-field']);
  assert.ok(byId(root, 'explore-strip').textContent.includes('ch09.challenge.halfField'));
  assert.equal(calls.chimes, 1);
  const item = collect(root, (node) => node.dataset.challenge === 'half-field')[0];
  assert.equal(item.classList.contains('done'), true);
});

test('the challenge list passes the challenge params to t', () => {
  const { root } = start();
  const item = collect(root, (node) => node.dataset.challenge === 'half-field')[0];
  assert.equal(
    item.textContent,
    'ch09.challenge.halfField{"fieldGauss":7500,"megaElectronVoltsPerC":22.5}',
  );
});

test('a proton at 63 MeV/c and 15 000 G marks same-curvature; the snapshot keeps it', () => {
  const { explore, root } = start();
  particleButton(root, 'proton').click();
  byId(root, 'explore-momentum').input(63);
  assert.deepEqual(explore.state().challenges, ['same-curvature']);
  const snapshot = explore.snapshot();
  assert.deepEqual(snapshot, { temperature: null, challenges: ['same-curvature'] });

  const second = createTrackExplore({
    doc: fakeDocument(),
    t,
    chapter,
    onChange: () => {},
    depth: () => 'explorer',
    sound: {},
  });
  second.restore(snapshot);
  second.view();
  assert.deepEqual(second.state().challenges, ['same-curvature']);
});

test('createExploreStrip puts the challenge params into its text', () => {
  const echo = (key, options) =>
    (key === 'explore.challengeOf' ? options.params.text : t(key, options));
  const strip = createExploreStrip({
    doc: fakeDocument(),
    t: echo,
    challenges: [{ id: 'a', key: 'k.a', params: { n: 1 } }],
  });
  strip.update(new Set(), []);
  assert.equal(strip.element.textContent, 'k.a{"n":1}');
});
