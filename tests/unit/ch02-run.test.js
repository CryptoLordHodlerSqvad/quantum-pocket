import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { schedule, kind } from '../../src/chapters/ch02.js';
import { createLightRun } from '../../src/ui/ch02-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch02.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const einsteinHypothesis = hypothesis('einstein');
const waveHypothesis = hypothesis('wave');
const points = kind.points(chapter, 1);

function fakeElement(tag) {
  return {
    tag,
    attributes: {},
    children: [],
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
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
  return { tick() {}, chime() {}, thud() {} };
}

function runWith(hypothesisUnderTest) {
  useManualTime();
  const calls = [];
  const run = createLightRun({
    doc: fakeDocument(),
    t: (key) => key,
    chapter,
    seed: 1,
    isVisible: () => true,
    onDone: (verdict) => calls.push(verdict),
    depth: () => 'explorer',
    sound: fakeSound(),
  });
  run.start(hypothesisUnderTest, null);
  return { run, calls };
}

test('schedule starts with the red light and ends with the verdict after the gap', () => {
  const events = schedule(points);
  assert.deepEqual(events[0], { at: 0, type: 'light', index: 0 });
  assert.deepEqual(events.at(-1), { at: 8200, type: 'verdict' });
});

test('schedule puts the light, the end and the next light at the seconds of each light', () => {
  const events = schedule(points);
  assert.ok(events.some((e) => e.type === 'end' && e.index === 0 && e.at === 3000));
  assert.ok(events.some((e) => e.type === 'light' && e.index === 1 && e.at === 3000));
  assert.ok(events.some((e) => e.type === 'end' && e.index === 1 && e.at === 4500));
  assert.ok(events.some((e) => e.type === 'light' && e.index === 2 && e.at === 4500));
});

test('schedule has no electron for the red and green lights', () => {
  const electrons = schedule(points).filter((e) => e.type === 'electron');
  assert.ok(electrons.every((e) => e.index === 2));
});

test('schedule places as many violet electrons as violet times between 4500 and 7500 ms', () => {
  const violet = schedule(points).filter((e) => e.type === 'electron');
  assert.equal(violet.length, points[2].times.length);
  for (const e of violet) {
    assert.ok(e.at >= 4500 && e.at <= 7500);
  }
});

test('schedule returns events sorted by time', () => {
  const events = schedule(points);
  for (let i = 1; i < events.length; i += 1) {
    assert.ok(events[i - 1].at <= events[i].at);
  }
});

test('einstein hypothesis: after 3.1 s the green light is on and red is measured at zero', () => {
  const { run } = runWith(einsteinHypothesis);
  run.advance(3100);
  const state = run.state();
  assert.equal(state.points, 1);
  assert.deepEqual(state.measured, [0]);
  assert.equal(state.electrons, 0);
  assert.equal(state.light, 'green');
});

test('einstein hypothesis: the verdict holds once and is reported to onDone', () => {
  const { run, calls } = runWith(einsteinHypothesis);
  run.advance(8300);
  assert.equal(run.state().verdict.holds, true);
  assert.equal(calls.length, 1);
});

test('wave hypothesis: the verdict fails on red with zero electrons over 3 s', () => {
  const { run, calls } = runWith(waveHypothesis);
  run.advance(8300);
  const { verdict } = run.state();
  assert.equal(verdict.holds, false);
  assert.equal(verdict.light, 'red');
  assert.equal(verdict.count, 0);
  assert.equal(verdict.seconds, 3);
  assert.equal(calls.length, 1);
});
