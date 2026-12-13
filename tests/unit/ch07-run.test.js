import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { highest, readings, runReadings } from '../../src/chapters/ch07-scan.js';
import { createCollectorRun } from '../../src/ui/ch07-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch07.json', import.meta.url), 'utf8'));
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
    value: '',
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
  const scans = fakeElement('ul');
  const nodes = { 'ch07-live': live, 'chapter-count': count, 'ch07-scans': scans };
  return {
    documentElement: { lang: 'en' },
    getElementById: (id) => nodes[id] ?? null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
    live,
    count,
    scans,
  };
}

function fakeSound() {
  return { tick() {}, chime() {}, thud() {} };
}

function findById(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const found = findById(child, id);
    if (found) return found;
  }
  return null;
}

function runWith(formula) {
  useManualTime();
  const calls = [];
  const doc = fakeDocument();
  const run = createCollectorRun({
    doc,
    t,
    chapter,
    seed: 7,
    isVisible: () => true,
    onDone: (verdict) => calls.push(verdict),
    depth: () => 'explorer',
    sound: fakeSound(),
  });
  run.start(hypothesis(formula), null);
  return { run, calls, doc };
}

test('de Broglie: 87 readings in three scans, then the verdict 700 ms after the last', () => {
  const { run, calls } = runWith('debroglie');
  run.advance(3000);
  assert.equal(run.state().readings, 10);
  run.advance(7700);
  assert.equal(run.state().readings, 87);
  assert.equal(run.state().verdict, null);
  run.advance(700);
  assert.equal(run.state().verdict.holds, true);
  assert.deepEqual(run.state().verdict.peaks, [
    { voltage: 54, x: 50 },
    { voltage: 64, x: 45 },
    { voltage: 44, x: 57.5 },
  ]);
  assert.equal(run.state().verdict.moved, 12.5);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], run.state().verdict);
});

test('transparent: the verdict fails', () => {
  const { run, calls } = runWith('transparent');
  run.advance(11400);
  assert.equal(run.state().verdict.holds, false);
  assert.equal(calls.length, 1);
});

test('measured holds the readings rounded to 4 decimals', () => {
  const { run } = runWith('debroglie');
  run.advance(11400);
  const expected = runReadings(chapter, 7).map(({ y }) => Number(y.toFixed(4)));
  assert.equal(run.state().measured.length, 87);
  assert.deepEqual(run.state().measured, expected);
});

test('live region speaks at the first and last reading of each scan only', () => {
  const { run, doc } = runWith('debroglie');
  const spoken = [];
  const replace = doc.live.replaceChildren.bind(doc.live);
  doc.live.replaceChildren = (...nodes) => {
    spoken.push(...nodes.map((node) => node.textContent));
    replace(...nodes);
  };
  for (let clock = 0; clock < 11400; clock += 25) run.advance(25);
  assert.deepEqual(spoken, [
    t('ch07.phase.start', { params: { voltage: 54, min: 20, max: 90 } }),
    t('ch07.phase.end', { params: { voltage: 54, peak: 50 } }),
    t('ch07.phase.start', { params: { voltage: 64, min: 20, max: 90 } }),
    t('ch07.phase.end', { params: { voltage: 64, peak: 45 } }),
    t('ch07.phase.start', { params: { voltage: 44, min: 20, max: 90 } }),
    t('ch07.phase.end', { params: { voltage: 44, peak: 57.5 } }),
  ]);
});

test('the second scan starts after 30 readings: count row and scan legend', () => {
  const { run, doc } = runWith('debroglie');
  run.advance(3000);
  run.advance(2000);
  assert.equal(run.state().readings, 30);
  assert.equal(run.state().voltage, 64);
  assert.equal(doc.count.textContent, t('ch07.readings', { params: { count: 1, voltage: 64 } }));
  assert.deepEqual(
    doc.scans.children.map((item) => item.className),
    ['scan-0', 'scan-1'],
  );
});

test('de Broglie verdict: the slider moves the chart and the peak to the picked voltage', () => {
  const { run } = runWith('debroglie');
  run.advance(11400);
  assert.equal(run.state().wonder, null);
  assert.equal(run.state().peak, null);
  const view = run.view();
  const oldChart = view.children[0];
  const range = findById(view, 'ch07-voltage');
  range.value = '48';
  range.fire('input');
  assert.equal(run.state().wonder, 48);
  assert.equal(run.state().peak, highest(readings(chapter, 7, 48)).x);
  assert.ok(oldChart.replaced);
  assert.ok(findById(view, 'ch07-voltage-value').textContent.startsWith('ch07.voltage.value'));
  assert.ok(findById(view, 'ch07-voltage-value').textContent.includes('"voltage":48'));
});

test('transparent verdict has no voltage slider', () => {
  const { run } = runWith('transparent');
  run.advance(11400);
  assert.equal(findById(run.view(), 'ch07-voltage'), null);
});

test('togglePause stops the run; reset clears the wonder and the readings', () => {
  const { run } = runWith('debroglie');
  run.advance(3000);
  run.togglePause();
  run.advance(1000);
  assert.equal(run.state().readings, 10);
  assert.equal(run.state().paused, true);
  run.togglePause();
  run.advance(11400);
  assert.notEqual(run.state().verdict, null);
  run.reset();
  assert.equal(run.state().wonder, null);
  assert.equal(run.state().peak, null);
  assert.equal(run.state().readings, 0);
});
