import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSound } from '../../src/audio/sound.js';
import { createDetails } from '../../src/ui/details/details.js';

function fakeDoc() {
  return {
    createElement() {
      const words = new Set();
      const node = {
        id: '',
        textContent: '',
        classList: {
          add: (word) => words.add(word),
          remove: (word) => words.delete(word),
          contains: (word) => words.has(word),
        },
      };
      Object.defineProperty(node, 'className', {
        get: () => [...words].join(' '),
        set: (value) => {
          words.clear();
          for (const word of String(value).split(' ').filter(Boolean)) words.add(word);
        },
      });
      return node;
    },
  };
}

function fakeSound() {
  const calls = [];
  return { calls, stamp: () => calls.push('stamp') };
}

function fakeTimer() {
  const timers = [];
  return { timers, setTimer: (fn, ms) => timers.push({ fn, ms }) };
}

test('first year call stamps once after 500 ms', () => {
  const sound = fakeSound();
  const { timers, setTimer } = fakeTimer();
  const details = createDetails({ doc: fakeDoc(), sound, win: {}, setTimer });
  const node = details.year({ year: 1900 });
  assert.equal(node.id, 'chapter-year');
  assert.equal(node.textContent, '1900');
  assert.equal(node.classList.contains('stamping'), true);
  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, 500);
  timers[0].fn();
  assert.deepEqual(sound.calls, ['stamp']);
});

test('later year calls neither stamp nor schedule', () => {
  const { timers, setTimer } = fakeTimer();
  const details = createDetails({ doc: fakeDoc(), sound: fakeSound(), win: {}, setTimer });
  details.year({ year: 1900 });
  const node = details.year({ year: 1900 });
  assert.equal(node.classList.contains('stamping'), false);
  assert.equal(timers.length, 1);
});

test('reset makes the next year stamp again', () => {
  const { timers, setTimer } = fakeTimer();
  const details = createDetails({ doc: fakeDoc(), sound: fakeSound(), win: {}, setTimer });
  details.year({ year: 1900 });
  details.reset();
  const node = details.year({ year: 1900 });
  assert.equal(node.classList.contains('stamping'), true);
  assert.equal(timers.length, 2);
});

test('thumb without IntersectionObserver does not throw', () => {
  const details = createDetails({ doc: fakeDoc(), sound: fakeSound(), win: {}, setTimer: () => {} });
  const svg = { querySelector: () => null };
  assert.doesNotThrow(() => details.thumb(svg, 'h1'));
});

test('stamp schedules one 140 Hz oscillator when sound is on', () => {
  const oscillators = [];
  const ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    createOscillator() {
      const osc = { type: 'sine', frequency: { value: 0 }, connect() {}, start() {}, stop() {} };
      oscillators.push(osc);
      return osc;
    },
    createGain() {
      return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} };
    },
    resume: () => Promise.resolve(),
  };
  class FakeAudioContext {
    constructor() {
      return ctx;
    }
  }
  const sound = createSound({ AudioContextClass: FakeAudioContext });
  assert.equal(typeof sound.stamp, 'function');
  sound.unlock();
  sound.stamp();
  assert.equal(oscillators.length, 1);
  assert.equal(oscillators[0].frequency.value, 140);
});
