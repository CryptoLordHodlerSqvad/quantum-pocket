import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSound } from '../../src/audio/sound.js';

function fakeContextClass({ state = 'running', throwOnCreate = false } = {}) {
  const oscillators = [];
  const ctx = {
    state,
    currentTime: 0,
    destination: {},
    resumed: 0,
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: { value: 0 },
        connect() {},
        start() {},
        stop() {},
      };
      oscillators.push(osc);
      return osc;
    },
    createGain() {
      return {
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {} },
        connect() {},
      };
    },
    resume() {
      ctx.resumed += 1;
      return Promise.resolve();
    },
  };
  class FakeAudioContext {
    constructor() {
      if (throwOnCreate) throw new Error('no audio');
      return ctx;
    }
  }
  return { FakeAudioContext, ctx, oscillators };
}

test('missing AudioContextClass makes every method a no-op', () => {
  const sound = createSound({ AudioContextClass: undefined });
  sound.unlock();
  sound.setEnabled(true);
  sound.tick(0.5);
  sound.twoNote();
  sound.chime();
  sound.thud();
  assert.equal(sound.enabled(), true);
});

test('nothing is created before unlock', () => {
  const { FakeAudioContext, oscillators } = fakeContextClass();
  const sound = createSound({ AudioContextClass: FakeAudioContext });
  sound.tick(0.5);
  assert.equal(oscillators.length, 0);
});

test('after unlock tick creates one oscillator at 600 Hz', () => {
  const { FakeAudioContext, oscillators } = fakeContextClass();
  const sound = createSound({ AudioContextClass: FakeAudioContext });
  sound.unlock();
  sound.tick(0.5);
  assert.equal(oscillators.length, 1);
  assert.equal(oscillators[0].frequency.value, 600);
});

test('disabled sound creates nothing', () => {
  const { FakeAudioContext, oscillators } = fakeContextClass();
  const sound = createSound({ AudioContextClass: FakeAudioContext });
  sound.unlock();
  sound.setEnabled(false);
  assert.equal(sound.enabled(), false);
  sound.twoNote();
  assert.equal(oscillators.length, 0);
});

test('suspended context is resumed on the next unlock', () => {
  const { FakeAudioContext, ctx } = fakeContextClass({ state: 'suspended' });
  const sound = createSound({ AudioContextClass: FakeAudioContext });
  sound.unlock();
  assert.equal(ctx.resumed, 0);
  sound.unlock();
  assert.equal(ctx.resumed, 1);
});

test('a constructor that throws leaves every method a no-op', () => {
  const { FakeAudioContext, oscillators } = fakeContextClass({ throwOnCreate: true });
  const sound = createSound({ AudioContextClass: FakeAudioContext });
  sound.unlock();
  sound.unlock();
  sound.tick(0.2);
  sound.twoNote();
  sound.chime();
  sound.thud();
  assert.equal(oscillators.length, 0);
});
