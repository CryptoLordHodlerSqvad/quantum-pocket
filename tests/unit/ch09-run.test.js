import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTrackRun } from '../../src/ui/ch09-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch09.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const t = (key, options = {}) => `${key}${JSON.stringify(options.params ?? {})}`;

function fakeElement(tag) {
  const classes = new Set();
  const listeners = {};
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    classes,
    classList: {
      add: (name) => classes.add(name),
      contains: (name) => classes.has(name),
      remove: (name) => classes.delete(name),
    },
    addEventListener(type, listener) { listeners[type] = listener; },
    fire(type) { listeners[type]?.(); },
    setAttribute(name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    replaceWith(...nodes) { this.replaced = nodes; },
    querySelector: () => null,
  };
}

function fakeDocument() {
  const live = fakeElement('div');
  const count = fakeElement('p');
  const readings = fakeElement('ul');
  const nodes = { 'ch09-live': live, 'chapter-count': count, 'ch09-readings': readings };
  return {
    documentElement: { lang: 'en' },
    getElementById: (id) => nodes[id] ?? null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
    live,
    count,
    readings,
  };
}

function fakeSound() {
  const calls = { tick: 0, chime: 0, thud: 0 };
  return {
    calls,
    tick() { calls.tick += 1; },
    chime() { calls.chime += 1; },
    thud() { calls.thud += 1; },
  };
}

function runWith(id, ghost = null) {
  useManualTime();
  const verdicts = [];
  const doc = fakeDocument();
  const sound = fakeSound();
  const run = createTrackRun({
    doc,
    t,
    chapter,
    seed: 9,
    isVisible: () => true,
    onDone: (verdict) => verdicts.push(verdict),
    depth: () => 'explorer',
    sound,
  });
  run.start(hypothesis(id), ghost);
  return { run, verdicts, doc, sound };
}

function findById(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const found = findById(child, id);
    if (found) return found;
  }
  return null;
}

test('before start the run is idle', () => {
  useManualTime();
  const run = createTrackRun({
    doc: fakeDocument(),
    t,
    chapter,
    seed: 9,
    isVisible: () => true,
    onDone: () => {},
    depth: () => 'explorer',
    sound: fakeSound(),
  });
  assert.equal(run.running(), false);
  assert.equal(run.state().points, 0);
});

test('the photograph appears at once, then the three measurements every stepMs', () => {
  const { run, doc } = runWith('positive');
  run.advance(0);
  assert.equal(run.state().photo, true);
  assert.equal(run.state().drops, 78);
  assert.equal(run.state().points, 0);
  assert.equal(doc.live.children[0].textContent, t('ch09.phase.photo'));
  run.advance(900);
  assert.equal(run.state().points, 1);
  assert.deepEqual(run.state().readings, ['below']);
  assert.deepEqual(run.state().measured, [14]);
  assert.equal(doc.live.children[0].textContent, t('ch09.reading.below', { params: { radius: '14.0' } }));
  run.advance(1800);
  assert.equal(run.state().points, 3);
  assert.deepEqual(run.state().measured, [14, 5, 5]);
  assert.equal(run.state().verdict, null);
});

test('the verdict comes 700 ms after the last measurement: positive holds', () => {
  const { run, verdicts, sound } = runWith('positive');
  run.advance(2700);
  assert.equal(run.state().verdict, null);
  run.advance(700);
  assert.equal(run.state().verdict.holds, true);
  assert.equal(run.state().verdict.exitAbove, true);
  assert.equal(verdicts.length, 1);
  assert.deepEqual(verdicts[0], run.state().verdict);
  assert.equal(sound.calls.thud, 0);
  assert.equal(run.running(), false);
});

test('electron fails the verdict and thuds', () => {
  const { run, sound } = runWith('electron');
  run.advance(5200);
  assert.equal(run.state().verdict.holds, false);
  assert.equal(sound.calls.thud, 1);
});

test('proton fails: the track is longer than the proton range', () => {
  const { run } = runWith('proton');
  run.advance(5200);
  assert.equal(run.state().verdict.holds, false);
  assert.ok(run.state().verdict.times > 12.9 && run.state().verdict.times < 13.1);
});

test('togglePause stops the measurements; a second toggle resumes them', () => {
  const { run } = runWith('positive');
  run.advance(900);
  run.togglePause();
  run.advance(1800);
  assert.equal(run.state().points, 1);
  assert.equal(run.state().paused, true);
  run.togglePause();
  run.advance(1800);
  assert.equal(run.state().points, 3);
});

test('view has the nature chamber before the verdict and the gap after a failed one', () => {
  const { run } = runWith('electron');
  assert.notEqual(findById(run.view(), 'chapter-nature'), null);
  run.advance(5200);
  assert.notEqual(findById(run.view(), 'chapter-gap'), null);
});
