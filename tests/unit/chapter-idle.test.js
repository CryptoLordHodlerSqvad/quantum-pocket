import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createChapterIdle } from '../../src/ui/chapter-idle.js';

function fixture({ wakeResult = true } = {}) {
  const log = [];
  const timer = { onIdle: null };
  const makeTimer = (opts) => {
    timer.onIdle = opts.onIdle;
    return {
      arm: () => log.push('arm'),
      stop: () => log.push('stop'),
      advance() {},
    };
  };
  const section = fakeTarget();
  const doc = { ...fakeTarget(), hidden: false };
  const bench = { setIdle: (on) => log.push(`setIdle:${on}`) };
  const aid = {
    wake: () => {
      log.push('wake');
      return wakeResult;
    },
    sleep: () => log.push('sleep'),
  };
  const state = { paused: false };
  const idle = createChapterIdle({
    doc,
    section,
    bench,
    aid,
    paused: () => state.paused,
    makeTimer,
  });
  return { log, section, doc, idle, state, fireIdle: () => timer.onIdle() };
}

function fakeTarget() {
  const listeners = [];
  return {
    listeners,
    addEventListener(type, fn, opts = {}) {
      const entry = { type, fn };
      listeners.push(entry);
      opts.signal?.addEventListener('abort', () => listeners.splice(listeners.indexOf(entry), 1));
    },
    dispatch(type) {
      for (const l of [...listeners]) if (l.type === type) l.fn({});
    },
    count(type) {
      return listeners.filter((l) => l.type === type).length;
    },
  };
}

test('bench: idle shows the sign and re-arms; the next action removes it and re-arms', () => {
  const { log, section, idle, fireIdle } = fixture();
  idle.enter('bench');
  assert.deepEqual(log, ['arm']);
  log.length = 0;
  fireIdle();
  assert.deepEqual(log, ['setIdle:true', 'arm']);
  assert.equal(idle.state(), true);
  log.length = 0;
  section.dispatch('pointerdown');
  assert.deepEqual(log, ['setIdle:false', 'arm']);
  assert.equal(idle.state(), false);
});

test('hypotheses: wake keeps the sign and the count does not re-arm', () => {
  const { log, section, idle, fireIdle } = fixture();
  idle.enter('hypotheses');
  log.length = 0;
  fireIdle();
  assert.deepEqual(log, ['wake']);
  assert.equal(idle.state(), true);
  log.length = 0;
  section.dispatch('pointerdown');
  assert.deepEqual(log, []);
  idle.enter('bench');
  assert.equal(log.filter((x) => x === 'sleep').length, 1);
});

test('read: stops the timer and drops every listener', () => {
  const { log, section, doc, idle } = fixture();
  idle.enter('bench');
  log.length = 0;
  idle.enter('read');
  assert.deepEqual(log, ['stop']);
  assert.equal(section.listeners.length, 0);
  assert.equal(doc.listeners.length, 0);
});

test('paused or hidden: onIdle re-arms without showing anything', () => {
  const { log, doc, idle, state, fireIdle } = fixture();
  idle.enter('bench');
  log.length = 0;
  state.paused = true;
  fireIdle();
  assert.deepEqual(log, ['arm']);
  state.paused = false;
  log.length = 0;
  doc.hidden = true;
  fireIdle();
  assert.deepEqual(log, ['arm']);
});

test('visibilitychange: hidden stops, visible arms', () => {
  const { log, doc, idle } = fixture();
  idle.enter('bench');
  log.length = 0;
  doc.hidden = true;
  doc.dispatch('visibilitychange');
  assert.deepEqual(log, ['stop']);
  log.length = 0;
  doc.hidden = false;
  doc.dispatch('visibilitychange');
  assert.deepEqual(log, ['arm']);
});

test('entering bench twice keeps one listener per type', () => {
  const { section, idle } = fixture();
  idle.enter('bench');
  idle.enter('bench');
  for (const type of ['pointerdown', 'keydown', 'scroll']) assert.equal(section.count(type), 1);
});
