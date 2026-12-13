import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FIRST_HOLD_MS,
  SLICE_MS,
  firedAt,
  startPace,
  stepPace,
} from '../../src/chapters/ch03-pace.js';

const HITS = [
  { index: 39, angle: 0.7 },
  { index: 44, angle: 2 },
  { index: 59, angle: 0.1 },
  { index: 79, angle: 2.5 },
];
const ENV = {
  total: 1000,
  hits: HITS,
  isBack: (h) => h.angle > Math.PI / 2,
  drawnFrom: Math.PI / 6,
};

function runSlices(env, ms = SLICE_MS) {
  let state = startPace();
  const events = [];
  let guard = 0;
  while (!state.done && guard < 100000) {
    const step = stepPace(state, ms, env);
    state = step.state;
    events.push(...step.events);
    guard += 1;
  }
  return { state, events };
}

function hitEvents(events) {
  return events.filter((e) => e.type !== 'alpha').map((e) => (e.hit
    ? `${e.type}:${e.hit.index}${e.type === 'back' ? `:${e.first}` : ''}`
    : e.type));
}

test('firedAt matches the reference points', () => {
  const expected = [
    [0, 1], [499, 1], [500, 2], [4999, 10], [5000, 10], [5100, 11],
    [6999, 29], [7000, 30], [8000, 51], [15000, 472765], [16000, 1000000],
  ];
  for (const [ms, count] of expected) {
    assert.equal(firedAt(ms, 1000000), count, `ms ${ms}`);
  }
});

test('firedAt never decreases and is capped by total', () => {
  let previous = 0;
  for (let ms = 0; ms <= 20000; ms += 7) {
    const count = firedAt(ms, 1000000);
    assert.ok(count >= previous, `ms ${ms}`);
    previous = count;
  }
  assert.equal(firedAt(4000, 5), 5);
});

test('a slice-by-slice run yields wide, back, end and verdict in order', () => {
  const { state, events } = runSlices(ENV);
  assert.deepEqual(hitEvents(events), [
    'wide:39',
    'back:44:true',
    'back:79:false',
    'end',
    'verdict',
  ]);
  assert.equal(state.back, 2);
  assert.equal(state.fired, 1000);
  assert.equal(state.done, true);
});

test('fired stays at the stop while the hold lasts', () => {
  let state = startPace();
  let backEvent = false;
  for (let i = 0; i < 1000 && !backEvent; i += 1) {
    const step = stepPace(state, SLICE_MS, ENV);
    state = step.state;
    backEvent = step.events.some((e) => e.type === 'back' && e.hit.index === 44);
  }
  assert.ok(backEvent);
  assert.equal(state.fired, 45);
  for (let i = 0; i < FIRST_HOLD_MS / SLICE_MS - 1; i += 1) {
    state = stepPace(state, SLICE_MS, ENV).state;
    assert.equal(state.fired, 45);
  }
});

test('one 60000 ms call gives the same hit events and finishes', () => {
  const { events } = runSlices(ENV);
  const single = stepPace(startPace(), 60000, ENV);
  assert.deepEqual(hitEvents(single.events), hitEvents(events));
  assert.equal(single.state.done, true);
});

test('same calls give deep-equal results and the input is not mutated', () => {
  const start = startPace();
  const snapshot = JSON.stringify(start);
  const first = stepPace(start, 1000, ENV);
  const second = stepPace(start, 1000, ENV);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(start), snapshot);
});

test('without hits the first 5000 ms fire alphas 0 to 9, one each', () => {
  const env = { total: 1000, hits: [], isBack: () => false, drawnFrom: 0 };
  let state = startPace();
  const indices = [];
  for (let elapsed = 0; elapsed < 5000; elapsed += SLICE_MS) {
    const step = stepPace(state, SLICE_MS, env);
    state = step.state;
    for (const e of step.events) indices.push(e.index);
    if (elapsed === 0) assert.equal(step.events[0].index, 0);
  }
  assert.deepEqual(indices, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});
