import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPairRun } from '../../src/ui/ch10-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';
import { formatTimes } from '../../src/ui/predict-axis.js';
import {
  checkpointsOf,
  crackAt,
  estimateAt,
  runPairs,
} from '../../src/chapters/ch10-pairs.js';
import { estimateText } from '../../src/ui/ch10-rows.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch10.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const t = (key, options = {}) => `${key}${JSON.stringify(options.params ?? {})}`;
const pairs = runPairs(chapter, 7);

function fakeElement(tag) {
  const classes = new Set();
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    classList: {
      add: (name) => classes.add(name),
      contains: (name) => classes.has(name),
      remove: (name) => classes.delete(name),
    },
    setAttribute(name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    replaceWith(...nodes) { this.replaced = nodes; },
    querySelector: () => null,
    addEventListener() {},
  };
}

function fakeDocument() {
  const nodes = {
    'ch10-live': fakeElement('div'),
    'chapter-count': fakeElement('p'),
    'ch10-estimate': fakeElement('p'),
    'ch10-sides': fakeElement('p'),
    'ch10-flash-left': fakeElement('span'),
    'ch10-flash-right': fakeElement('span'),
  };
  const announcements = [];
  const replace = nodes['ch10-live'].replaceChildren.bind(nodes['ch10-live']);
  nodes['ch10-live'].replaceChildren = (...items) => {
    announcements.push(...items.map((item) => item.textContent));
    replace(...items);
  };
  return {
    documentElement: { lang: 'en' },
    getElementById: (id) => nodes[id] ?? null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
    nodes,
    announcements,
  };
}

function fakeSound() {
  const counts = { tick: 0, chime: 0, thud: 0 };
  return {
    counts,
    tick() { counts.tick += 1; },
    chime() { counts.chime += 1; },
    thud() { counts.thud += 1; },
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

function runWith(formula) {
  useManualTime();
  const verdicts = [];
  const doc = fakeDocument();
  const sound = fakeSound();
  const run = createPairRun({
    doc,
    t,
    chapter,
    seed: 7,
    isVisible: () => true,
    onDone: (verdict) => verdicts.push(verdict),
    depth: () => 'explorer',
    sound,
  });
  run.start(hypothesis(formula), null);
  return { run, verdicts, doc, sound };
}

test('the first pair and the start line come at once; ten pairs by 4.5 s', () => {
  const { run, doc, sound } = runWith('quantum');
  run.advance(0);
  assert.equal(run.state().pairs, 1);
  assert.equal(sound.counts.tick, 1);
  assert.deepEqual(doc.announcements, [t('ch10.phase.start', { params: chapter.experiment.angles })]);
  run.advance(4500);
  assert.equal(run.state().pairs, 10);
  assert.equal(sound.counts.tick, 10);
  assert.equal(doc.nodes['ch10-estimate'].textContent, estimateText(t, 'en', estimateAt(pairs, 10)));
});

test('all 2048 pairs by 11 067 ms: checkpoints, crack and end line, no verdict yet', () => {
  const { run, doc, sound } = runWith('quantum');
  run.advance(0);
  run.advance(4500);
  run.advance(6567);
  const state = run.state();
  assert.equal(state.pairs, 2048);
  assert.equal(state.verdict, null);
  const expected = checkpointsOf(chapter, pairs).map(({ S }) => Number(S.toFixed(4)));
  assert.deepEqual(state.measured, expected);
  assert.equal(state.cracked, crackAt(chapter, pairs));
  const crack = checkpointsOf(chapter, pairs).find((c) => c.pairs === state.cracked);
  const two = (value) => formatTimes('en', value, 2);
  assert.deepEqual(doc.announcements, [
    t('ch10.phase.start', { params: chapter.experiment.angles }),
    t('ch10.phase.crack', { params: { s: two(crack.S), error: two(crack.error) } }),
    t('ch10.phase.end', {
      params: { count: 2048, s: two(estimateAt(pairs, 2048).S), error: two(estimateAt(pairs, 2048).error) },
    }),
  ]);
  assert.equal(sound.counts.tick, 10);
});

test('quantum verdict 700 ms after the last pair: holds, one onDone', () => {
  const { run, verdicts } = runWith('quantum');
  run.advance(11067);
  run.advance(700);
  assert.equal(run.state().verdict.holds, true);
  assert.equal(run.state().verdict.S, Number(estimateAt(pairs, 2048).S.toFixed(4)));
  assert.equal(verdicts.length, 1);
});

test('local verdict fails and counts one thud', () => {
  const { run, verdicts, sound } = runWith('local');
  run.advance(11067);
  run.advance(700);
  assert.equal(run.state().verdict.holds, false);
  assert.equal(verdicts.length, 1);
  assert.equal(sound.counts.thud, 1);
  assert.equal(sound.counts.chime, 0);
});

test('the finished chart has the estimate curve, the crack and six checkpoints', () => {
  const { run } = runWith('quantum');
  run.advance(11067);
  run.advance(700);
  const svg = find(run.view(), (node) => node.tag === 'svg');
  const curve = find(svg, (node) => node.attributes['data-curve'] === 'estimate');
  assert.equal(curve.attributes.points.split(' ').length, 511);
  assert.ok(find(svg, (node) => node.attributes['data-curve'] === 'crack'));
  const points = svg.children.filter((node) => node.attributes.class === 'chart-point');
  assert.equal(points.length, 6);
});

test('view is the nature screen before the verdict and the gap screen after a local verdict', () => {
  const { run } = runWith('local');
  assert.ok(find(run.view(), (node) => node.id === 'chapter-nature'));
  run.advance(11067);
  run.advance(700);
  assert.ok(find(run.view(), (node) => node.id === 'chapter-gap'));
});

test('togglePause stops the clock; reset returns to the idle state', () => {
  const { run } = runWith('quantum');
  run.advance(3000);
  const before = run.state().pairs;
  run.togglePause();
  run.advance(1000);
  assert.equal(run.state().pairs, before);
  assert.equal(run.state().paused, true);
  run.reset();
  const state = run.state();
  assert.equal(state.pairs, 0);
  assert.equal(state.estimate, null);
  assert.equal(state.shares, null);
  assert.equal(state.cracked, null);
});
