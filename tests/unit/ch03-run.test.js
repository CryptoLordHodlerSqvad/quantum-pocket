import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, measuredPoints, scatterings } from '../../src/chapters/ch03.js';
import { createScatterRun } from '../../src/ui/ch03-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch03.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const thomsonHypothesis = hypothesis('thomson');
const rutherfordHypothesis = hypothesis('rutherford');

function fakeElement(tag) {
  return {
    tag,
    attributes: {},
    children: [],
    classList: { add() {}, remove() {}, toggle() {} },
    dataset: {},
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    remove() {},
    querySelector: () => null,
  };
}

function fakeDocument() {
  return {
    documentElement: { lang: 'en' },
    getElementById: () => null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
}

function fakeSound() {
  const calls = { tick: 0, chime: 0, thud: 0 };
  return {
    calls,
    tick() {
      calls.tick += 1;
    },
    chime() {
      calls.chime += 1;
    },
    thud() {
      calls.thud += 1;
    },
  };
}

function runWith(hypothesisUnderTest) {
  useManualTime();
  const verdicts = [];
  const sound = fakeSound();
  const run = createScatterRun({
    doc: fakeDocument(),
    t: (key) => key,
    chapter,
    seed: 1,
    isVisible: () => true,
    onDone: (verdict) => verdicts.push(verdict),
    depth: () => 'explorer',
    sound,
  });
  run.start(hypothesisUnderTest, null);
  return { run, verdicts, sound };
}

test('thomson hypothesis: the verdict fails once the run ends and is reported to onDone', () => {
  const { run, verdicts, sound } = runWith(thomsonHypothesis);
  run.advance(60000);
  const { verdict, points, back, measured } = run.state();
  const hits = scatterings(chapter, 1);
  assert.equal(verdict.holds, false);
  assert.equal(verdict.count, judge(chapter, hits, 'thomson').count);
  assert.equal(verdicts.length, 1);
  assert.equal(points, 1000000);
  assert.equal(back, verdict.count);
  assert.deepEqual(measured, measuredPoints(chapter, hits).map((p) => p.count));
  assert.equal(sound.calls.thud, 1);
});

test('rutherford hypothesis: the verdict holds and expects the same back count as judge', () => {
  const { run } = runWith(rutherfordHypothesis);
  run.advance(60000);
  const { verdict } = run.state();
  const expected = judge(chapter, scatterings(chapter, 1), 'rutherford').expected;
  assert.equal(verdict.holds, true);
  assert.ok(Math.abs(verdict.expected - expected) <= 1e-9 * Math.abs(expected));
});

test('after 1 s the first three alphas are fired and there is no verdict yet', () => {
  const { run } = runWith(thomsonHypothesis);
  run.advance(1000);
  const state = run.state();
  assert.equal(state.points, 3);
  assert.equal(state.verdict, null);
});

test('a paused run fires no alpha', () => {
  const { run } = runWith(thomsonHypothesis);
  run.advance(1000);
  run.togglePause();
  run.advance(5000);
  const state = run.state();
  assert.equal(state.points, 3);
  assert.equal(state.paused, true);
});

test('the first ten alphas each tick the sound once in 16 ms slices', () => {
  const { run, sound } = runWith(thomsonHypothesis);
  for (let i = 0; i < 312; i += 1) run.advance(16);
  assert.equal(sound.calls.tick, 10);
});

test('the scatter run source has no interval timer and no Math.random', () => {
  const source = readFileSync(new URL('../../src/ui/ch03-run.js', import.meta.url), 'utf8');
  assert.equal(source.includes('setInterval'), false);
  assert.equal(source.includes('Math.random'), false);
});
