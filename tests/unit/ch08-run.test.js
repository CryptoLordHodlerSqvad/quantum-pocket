import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { measure } from '../../src/chapters/ch08.js';
import { createOrbitalRun } from '../../src/ui/ch08-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch08.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;
const SEED = 7;
const radii = measure(chapter, SEED);
const beyond = radii.filter((r) => r > 53).length;
const inside = radii.filter((r) => r < 400).length;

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
  const nodes = { 'ch08-live': live, 'chapter-count': count };
  const doc = {
    documentElement: { lang: 'en' },
    defaultView: { innerHeight: 640 },
    getElementById: (id) => nodes[id] ?? null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
  return { doc, log, count };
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

function runWith(id) {
  useManualTime();
  const { doc, log, count } = harness();
  const calls = [];
  const run = createOrbitalRun({
    doc,
    t,
    chapter,
    seed: SEED,
    isVisible: () => true,
    onDone: (verdict) => calls.push(verdict),
    depth: () => 'explorer',
    sound: { tick() {}, chime() {}, thud() {} },
  });
  run.start(hypothesis(id), null);
  return { run, calls, log, count };
}

test('after 3 s ten measurements, after 12 s all 100 and no verdict, the verdict 700 ms later', () => {
  const { run, calls } = runWith('dots');
  run.advance(3000);
  assert.equal(run.state().points, 10);
  run.advance(9000);
  assert.equal(run.state().points, 100);
  assert.equal(run.state().verdict, null);
  run.advance(700);
  assert.equal(run.state().verdict.holds, true);
  assert.equal(calls.length, 1);
});

test('dots holds with the counts of the seed and expected 68; ring and charge do not hold', () => {
  const { run, calls } = runWith('dots');
  run.advance(12700);
  const verdict = run.state().verdict;
  assert.equal(verdict.holds, true);
  assert.equal(verdict.count, 100);
  assert.equal(verdict.beyond, beyond);
  assert.equal(verdict.expected, 68);
  assert.equal(calls[0], verdict);

  for (const id of ['ring', 'charge']) {
    const other = runWith(id);
    other.run.advance(12700);
    assert.equal(other.run.state().verdict.holds, false);
    assert.equal(other.calls[0], other.run.state().verdict);
  }
});

test('measured holds the 100 radii of the seed, rounded to 2 decimals', () => {
  const { run } = runWith('dots');
  run.advance(12000);
  assert.deepEqual(run.state().measured, radii.map((r) => Number(r.toFixed(2))));
  assert.equal(run.state().measured.length, 100);
  assert.equal(run.state().beyond, beyond);
});

test('the live region speaks at the first and the last measurement only', () => {
  const { run, log } = runWith('dots');
  run.advance(12700);
  assert.deepEqual(log.flat(), [
    `ch08.phase.start${JSON.stringify({ distance: radii[0].toFixed(1) })}`,
    `ch08.phase.end${JSON.stringify({ count: 100, beyond, radius: 53 })}`,
  ]);
});

test('the chart holds one point per radius below 400 pm, each with r 2.5', () => {
  const { run } = runWith('dots');
  run.advance(12000);
  const points = findAll(run.view(), (node) => node.attributes.class === 'chart-point');
  assert.equal(points.length, inside);
  const circles = points.map((group) => group.children.find((child) => child.tag === 'circle'));
  assert.ok(circles.every((circle) => circle.attributes.r === 2.5));
});

test('the count row uses the singular after one measurement and the plural after two', () => {
  const { run, count } = runWith('dots');
  const beyondOf = (n) => radii.slice(0, n).filter((r) => r > 53).length;
  run.advance(300);
  const one = { count: 1, beyond: beyondOf(1), radius: 53 };
  assert.equal(count.textContent, `ch08.measured.one${JSON.stringify(one)}`);
  run.advance(300);
  const two = { count: 2, beyond: beyondOf(2), radius: 53 };
  assert.equal(count.textContent, `ch08.measured.other${JSON.stringify(two)}`);
});

test('pausing stops the clock; reset brings points to 0 and the verdict to null', () => {
  const { run } = runWith('dots');
  run.advance(3000);
  run.togglePause();
  run.advance(1000);
  assert.equal(run.state().points, 10);
  run.togglePause();
  run.advance(12700);
  assert.notEqual(run.state().verdict, null);
  run.reset();
  assert.equal(run.state().points, 0);
  assert.equal(run.state().verdict, null);
});

test('the run builds the count line with countText and no pluralKey of its own', () => {
  const text = readFileSync(new URL('../../src/ui/ch08-run.js', import.meta.url), 'utf8');
  assert.ok(text.includes('countText('));
  assert.ok(!text.includes('pluralKey'));
});
