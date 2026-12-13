import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { photonTimes, plateLines, points } from '../../src/chapters/ch04.js';
import { createSpectrumRun } from '../../src/ui/ch04-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch04.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const lines = plateLines(chapter);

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
  const run = createSpectrumRun({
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

test('photonTimes spaces the first 10 photons by 300 ms and the rest by 100 ms', () => {
  const times = photonTimes(60);
  assert.equal(times.length, 60);
  assert.equal(times[2], 900);
  assert.equal(times[9], 3000);
  assert.equal(times[10], 3100);
  assert.equal(times[59], 8000);
  for (let i = 1; i < times.length; i += 1) {
    assert.ok(times[i - 1] < times[i]);
  }
});

test('after 3 s ten photons are on the plate, after 8 s all sixty, verdict only after 700 ms more', () => {
  const { run, calls } = runWith(hypothesis('bohr'));
  run.advance(3000);
  assert.equal(run.state().points, 10);
  run.advance(5000);
  assert.equal(run.state().points, 60);
  assert.equal(run.state().verdict, null);
  run.advance(700);
  const { verdict } = run.state();
  assert.equal(verdict.holds, true);
  assert.equal(verdict.count, 60);
  assert.equal(verdict.lines, run.state().lines.length);
  assert.equal(calls.length, 1);
});

test('classical hypothesis: the verdict fails because photons sit on lines', () => {
  const { run, calls } = runWith(hypothesis('classical'));
  run.advance(8700);
  assert.equal(run.state().verdict.holds, false);
  assert.equal(calls.length, 1);
});

test('lines list only integer quantum numbers from 3 to 9', () => {
  const { run } = runWith(hypothesis('bohr'));
  run.advance(8700);
  const { lines: seen } = run.state();
  assert.ok(seen.length > 0);
  for (const n of seen) {
    assert.ok(Number.isInteger(n) && n >= 3 && n <= 9);
  }
});

test('measured holds sixty positions, each a plate line rounded to 2 decimals', () => {
  const { run } = runWith(hypothesis('bohr'));
  run.advance(8000);
  const { measured } = run.state();
  const rounded = new Set(lines.map((line) => Number(line.nm.toFixed(2))));
  assert.equal(measured.length, 60);
  for (const x of measured) {
    assert.ok(rounded.has(x));
  }
  assert.equal(points(chapter, 1).length, 60);
});

test('pausing stops the clock: no new photon while paused', () => {
  const { run } = runWith(hypothesis('bohr'));
  run.advance(3000);
  run.togglePause();
  run.advance(1000);
  assert.equal(run.state().points, 10);
  assert.equal(run.state().paused, true);
});
