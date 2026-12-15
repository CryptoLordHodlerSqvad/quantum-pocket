import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estimateAt, runPhotons, stepCounts, totals } from '../../src/chapters/ch11-photons.js';
import { TICK_D1, TICK_D2, createPhotonRun } from '../../src/ui/ch11-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch11.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const t = (key, options = {}) => `${key}${JSON.stringify(options.params ?? {})}`;
const photons = runPhotons(chapter, 7);

function fakeElement(tag) {
  const classes = new Set();
  const listeners = {};
  return {
    tag, id: '', className: '', textContent: '', attributes: {}, children: [], replaced: null,
    classList: { add: (n) => classes.add(n), contains: (n) => classes.has(n), remove: (n) => classes.delete(n) },
    addEventListener(type, listener) { listeners[type] = listener; }, fire(type) { listeners[type]?.(); },
    setAttribute(name, value) { this.attributes[name] = String(value); }, append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; }, replaceWith(...nodes) { this.replaced = nodes; },
    querySelector: () => null,
  };
}

function fakeDocument() {
  const nodes = {
    'ch11-live': fakeElement('div'), 'chapter-count': fakeElement('p'),
    'ch11-d1': fakeElement('span'), 'ch11-d2': fakeElement('span'),
  };
  return {
    ...nodes, documentElement: { lang: 'en' }, getElementById: (id) => nodes[id] ?? null,
    createElementNS: (_ns, tag) => fakeElement(tag), createElement: (tag) => fakeElement(tag),
  };
}

const fakeSound = () => ({
  ticks: [], chimes: 0, thuds: 0,
  tick(pitch) { this.ticks.push(pitch); },
  chime() { this.chimes += 1; },
  thud() { this.thuds += 1; },
});

function findWhere(node, test) {
  if (test(node)) return node;
  for (const child of node.children) {
    const found = findWhere(child, test);
    if (found) return found;
  }
  return null;
}

function runWith(formula) {
  useManualTime();
  const verdicts = [];
  const doc = fakeDocument();
  const sound = fakeSound();
  const run = createPhotonRun({
    doc, t, chapter, seed: 7, isVisible: () => true, sound,
    onDone: (verdict) => verdicts.push(verdict),
    depth: () => 'explorer',
  });
  const spoken = [];
  const live = doc.getElementById('ch11-live');
  const replace = live.replaceChildren.bind(live);
  live.replaceChildren = (...nodes) => { spoken.push(nodes.map((node) => node.textContent)); replace(...nodes); };
  run.start(hypothesis(formula), null);
  return { run, verdicts, doc, sound, spoken };
}

test('the first photon: one tick, the phase line, the count and the lit detector', () => {
  const { run, doc, sound } = runWith('woottersZurek');
  assert.ok(findWhere(run.view(), (n) => n.tag === 'svg'));
  run.advance(0);
  const first = photons[0].detector;
  const d1Node = doc.getElementById('ch11-d1');
  assert.equal(run.state().photons, 1);
  assert.deepEqual(sound.ticks, [first === 1 ? TICK_D1 : TICK_D2]);
  assert.equal(doc.getElementById('ch11-live').children[0].textContent, 'ch11.phase.start{"angle":45}');
  assert.equal(d1Node.textContent, t('ch11.clicks', { params: { n: 1, count: totals(photons, 1).d1 } }));
  assert.equal(d1Node.className, first === 1 ? 'ch11-cell on' : 'ch11-cell');
  assert.equal(doc.getElementById('ch11-d2').className, first === 2 ? 'ch11-cell on' : 'ch11-cell');
  run.advance(4500);
  assert.equal(run.state().photons, 10);
  assert.equal(sound.ticks.length, 10);
  assert.equal(doc.getElementById('chapter-count').textContent, t('ch11.photons', { params: { count: 10 } }));
});

test('1920 photons at the chapter 3 pace: no verdict before the end, state matches the engine', () => {
  const { run, verdicts, sound, spoken } = runWith('woottersZurek');
  run.advance(0);
  run.advance(4500);
  run.advance(6520);
  const state = run.state();
  assert.equal(state.photons, 1920);
  assert.equal(state.verdict, null);
  assert.deepEqual(state.totals, totals(photons));
  assert.equal(state.measured.length, 48);
  assert.deepEqual(state.measured, stepCounts(chapter, photons).map((s) => s.d1));
  assert.equal(spoken.length, 2);
  assert.equal(spoken[0][0], 'ch11.phase.start{"angle":45}');
  assert.ok(spoken[1][0].startsWith('ch11.phase.end{"count":1920'));
  assert.equal(sound.ticks.length, 10);
  assert.equal(verdicts.length, 0);
});

test('woottersZurek: the verdict holds 700 ms after the last photon, the electrons start at 10', () => {
  const { run, verdicts, sound } = runWith('woottersZurek');
  run.advance(0);
  run.advance(4500);
  run.advance(6520);
  run.advance(700);
  const state = run.state();
  assert.equal(state.verdict.holds, true);
  assert.equal(state.verdict.V, Number(estimateAt(chapter, photons).V.toFixed(4)));
  assert.equal(state.electrons, 10);
  assert.equal(verdicts.length, 1);
  assert.deepEqual(verdicts[0], state.verdict);
  assert.equal(sound.thuds, 0);
});

test('einstein: the verdict fails, no electrons, one thud', () => {
  const { run, verdicts, sound } = runWith('einstein');
  run.advance(0);
  run.advance(4500);
  run.advance(6520);
  run.advance(700);
  assert.equal(run.state().verdict.holds, false);
  assert.equal(run.state().electrons, null);
  assert.equal(sound.thuds, 1);
  assert.equal(verdicts.length, 1);
});

test('the finished chart holds both traces with 48 points each', () => {
  const { run } = runWith('woottersZurek');
  const svg = findWhere(run.view(), (n) => n.tag === 'svg');
  run.advance(11020);
  run.advance(700);
  const curves = findWhere(svg, (n) => n.attributes.class === 'chart-curves');
  const trace = (id) => curves.children.find((n) => n.attributes['data-curve'] === id);
  assert.equal(trace('trace-1').attributes.points.split(' ').length, 48);
  assert.equal(trace('trace-2').attributes.points.split(' ').length, 48);
});

test('view: nature before the verdict, gap for einstein, electrons picker for woottersZurek', () => {
  const nature = runWith('einstein');
  nature.run.advance(0);
  assert.ok(findWhere(nature.run.view(), (n) => n.id === 'chapter-nature'));
  nature.run.advance(11020);
  nature.run.advance(700);
  const gap = nature.run.view();
  assert.ok(findWhere(gap, (n) => n.id === 'chapter-gap'));
  assert.equal(findWhere(gap, (n) => n.id === 'ch11-electrons'), null);

  const wz = runWith('woottersZurek');
  wz.run.advance(11020);
  wz.run.advance(700);
  const box = findWhere(wz.run.view(), (n) => n.id === 'ch11-electrons');
  assert.ok(box);
  const button = (count) => findWhere(box, (n) => n.attributes['data-count'] === String(count));
  assert.equal(button(10).attributes['aria-pressed'], 'true');
  button(100).fire('click');
  assert.equal(wz.run.state().electrons, 100);
  const live = findWhere(box, (n) => n.id === 'ch11-electrons-live');
  assert.equal(live.textContent, t('ch11.electrons.shown', { params: { count: 100 } }));
});

test('togglePause stops the clock; reset returns to the idle run', () => {
  const { run } = runWith('woottersZurek');
  run.advance(3000);
  const before = run.state().photons;
  run.togglePause();
  run.advance(1000);
  assert.equal(run.state().photons, before);
  assert.equal(run.state().paused, true);
  run.reset();
  const state = run.state();
  assert.equal(state.photons, 0);
  assert.equal(state.estimate, null);
  assert.equal(state.electrons, null);
  assert.deepEqual(state.totals, { d1: 0, d2: 0 });
});
