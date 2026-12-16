import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { points, peakOf } from '../../src/chapters/ch06.js';
import { createScanRun } from '../../src/ui/ch06-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch06.json', import.meta.url), 'utf8'));
const { steps: _steps, ...plain } = chapter;
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    style: {},
    dataset: {},
    listener: null,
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
    replaceWith(next) {
      this.replacedBy = next;
    },
    addEventListener(_type, listener) {
      this.listener = listener;
    },
    click() {
      this.listener?.();
    },
    querySelector: () => null,
  };
}

function harness() {
  const log = [];
  const live = fakeElement('div');
  live.replaceChildren = (...nodes) => {
    log.push(nodes.map((node) => node.textContent));
    live.children = nodes;
  };
  const count = fakeElement('p');
  const nodes = { 'ch06-live': live, 'chapter-count': count };
  const doc = {
    documentElement: { lang: 'en' },
    defaultView: { innerHeight: 640 },
    getElementById: (id) => nodes[id] ?? null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
  return { doc, log };
}

function runWith(id, source = chapter) {
  useManualTime();
  const { doc, log } = harness();
  const calls = [];
  const run = createScanRun({
    doc,
    t,
    chapter: source,
    seed: 1,
    isVisible: () => true,
    onDone: (verdict) => calls.push(verdict),
    depth: () => 'explorer',
    sound: { tick() {}, chime() {}, thud() {} },
  });
  run.start(hypothesis(id), null);
  return { run, calls, log };
}

function findAll(node, predicate) {
  const found = [];
  const visit = (current) => {
    if (predicate(current)) found.push(current);
    current.children.forEach(visit);
  };
  visit(node);
  return found;
}

test('after 3 s ten readings, after 6.1 s all 41 and no verdict, the verdict 700 ms later', () => {
  const { run, calls } = runWith('thomson');
  run.advance(3000);
  assert.equal(run.state().points, 10);
  run.advance(3100);
  assert.equal(run.state().points, 41);
  assert.equal(run.state().verdict, null);
  run.advance(700);
  assert.equal(run.state().verdict.holds, false);
  assert.equal(calls.length, 1);
});

test('Compton holds with the peak at 73.2 pm and lambda0 at 70.8 pm', () => {
  const { run, calls } = runWith('compton');
  run.advance(10000);
  const { verdict } = run.state();
  assert.equal(verdict.holds, true);
  assert.ok(Math.abs(verdict.peak - 73.2) < 1e-9);
  assert.equal(verdict.lambda0, 70.8);
  assert.equal(calls.length, 1);
});

test('measured holds the 41 readings of the seed, rounded to 4 decimals', () => {
  const { run } = runWith('compton');
  run.advance(10000);
  const expected = points(chapter, 1).map((p) => Number(p.y.toFixed(4)));
  assert.deepEqual(run.state().measured, expected);
  assert.equal(run.state().measured.length, 41);
});

test('the live region speaks at the first and the last reading only', () => {
  const { run, log } = runWith('compton');
  run.advance(3000);
  run.advance(3100);
  run.advance(700);
  assert.deepEqual(log.flat(), [
    'ch06.phase.start{"angle":90,"min":69,"max":77}',
    'ch06.phase.end{"peak":"73.2"}',
  ]);
});

test('a tap on 135 degrees replaces the chart and tells the peak of that angle', () => {
  const { run } = runWith('compton', plain);
  assert.equal(run.state().angle, 90);
  assert.equal(run.state().peak, null);
  run.advance(10000);
  assert.ok(Math.abs(run.state().peak - 73.2) < 1e-9);
  const view = run.view();
  const oldChart = view.children[0];
  findAll(view, (node) => node.attributes['data-angle'] === '135')[0].click();
  assert.equal(run.state().angle, 135);
  assert.equal(run.state().peak, peakOf(points(chapter, 1, 135)).x);
  assert.ok(oldChart.replacedBy);
});

test('after a Compton verdict the picker follows the stamp in the view', () => {
  const { run } = runWith('compton', plain);
  run.advance(10000);
  const children = run.view().children;
  const stamp = children.findIndex((node) => node.className.includes('chapter-stamp'));
  assert.equal(children[stamp + 1].id, 'chapter-outcome');
  assert.equal(children[stamp + 2].id, 'ch06-angles-box');
});

test('after a Thomson verdict the view has no picker', () => {
  const { run } = runWith('thomson');
  run.advance(10000);
  assert.equal(findAll(run.view(), (node) => node.id === 'ch06-angles-box').length, 0);
});

test('pausing stops the clock; reset brings the angle back to 90 and the peak to null', () => {
  const { run } = runWith('compton', plain);
  run.advance(3000);
  run.togglePause();
  run.advance(1000);
  assert.equal(run.state().points, 10);
  run.togglePause();
  run.advance(10000);
  const view = run.view();
  findAll(view, (node) => node.attributes['data-angle'] === '45')[0].click();
  assert.equal(run.state().angle, 45);
  run.reset();
  assert.equal(run.state().angle, 90);
  assert.equal(run.state().peak, null);
});
