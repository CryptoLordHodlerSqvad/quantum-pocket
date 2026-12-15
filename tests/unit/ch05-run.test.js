import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { points } from '../../src/chapters/ch05.js';
import { createSilverRun } from '../../src/ui/ch05-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch05.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);

function fakeElement(tag) {
  const classes = new Set();
  return {
    tag,
    attributes: {},
    children: [],
    classes,
    classList: {
      add: (name) => classes.add(name),
      contains: (name) => classes.has(name),
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      this.children = nodes;
    },
    querySelector: () => null,
  };
}

function fakeDocument() {
  const live = fakeElement('div');
  const count = fakeElement('p');
  return {
    documentElement: { lang: 'en' },
    getElementById: (id) => ({ 'ch05-live': live, 'chapter-count': count })[id] ?? null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
    live,
    count,
  };
}

function fakeSound() {
  return { tick() {}, chime() {}, thud() {} };
}

function runWith(hypothesisUnderTest) {
  useManualTime();
  const calls = [];
  const doc = fakeDocument();
  const run = createSilverRun({
    doc,
    t: (key) => key,
    chapter,
    seed: 7,
    isVisible: () => true,
    onDone: (verdict) => calls.push(verdict),
    depth: () => 'explorer',
    sound: fakeSound(),
  });
  run.start(hypothesisUnderTest, null);
  return { run, calls, doc };
}

test('atoms reveal on the engine schedule, the plate develops 1200 ms after the last', () => {
  const { run, calls } = runWith(hypothesis('bohr'));
  const upper = points(chapter, 7).filter((atom) => atom.up).length;
  run.advance(3000);
  assert.equal(run.state().atoms, 10);
  run.advance(5749);
  assert.equal(run.state().atoms, 239);
  assert.equal(run.state().developed, false);
  run.advance(1);
  assert.equal(run.state().atoms, 240);
  assert.equal(run.state().developed, true);
  assert.ok(run.state().upper + run.state().lower === 240);
  assert.equal(run.state().upper, upper);
  assert.equal(run.state().verdict, null);
  run.advance(1199);
  assert.equal(run.state().verdict, null);
  run.advance(1);
  assert.deepEqual(run.state().verdict, {
    holds: true,
    count: 240,
    upper,
    lower: 240 - upper,
    outcome: { kind: 'unknown' },
  });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], run.state().verdict);
});

test('development adds the developed class to the chart', () => {
  const { run } = runWith(hypothesis('bohr'));
  run.advance(8750);
  assert.ok(run.view().children[1].classes.has('developed'));
});

test('classical hypothesis: the verdict fails with all 240 atoms', () => {
  const { run, calls } = runWith(hypothesis('classical'));
  run.advance(9950);
  assert.equal(run.state().verdict.holds, false);
  assert.equal(run.state().verdict.count, 240);
  assert.equal(calls.length, 1);
});

test('live region speaks at the first atom of each trace and at development only', () => {
  const { run, doc } = runWith(hypothesis('bohr'));
  const announcements = [];
  const { live } = doc;
  const replace = live.replaceChildren.bind(live);
  live.replaceChildren = (...nodes) => {
    announcements.push(nodes.map((node) => node.textContent));
    replace(...nodes);
  };
  for (let clock = 0; clock < 9950; clock += 25) run.advance(25);
  const spoken = announcements.flat().filter((line) => line !== undefined);
  const traces = spoken.filter((line) => /ch05\.phase\.(upper|lower)$/.test(line));
  const ends = spoken.filter((line) => line.startsWith('ch05.phase.end'));
  assert.equal(traces.length, 2);
  assert.equal(ends.length, 1);
  assert.ok(spoken.at(-1).startsWith('ch05.phase.end'));
});

test('togglePause stops the run; reset clears atoms and verdict', () => {
  const { run } = runWith(hypothesis('bohr'));
  run.advance(3000);
  run.togglePause();
  run.advance(1000);
  assert.equal(run.state().atoms, 10);
  assert.equal(run.state().paused, true);
  run.togglePause();
  run.advance(9950);
  assert.notEqual(run.state().verdict, null);
  run.reset();
  assert.equal(run.state().atoms, 0);
  assert.equal(run.state().verdict, null);
});
