import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPrefs } from '../../src/ui/prefs.js';

function fixture() {
  const settings = { sound: true };
  const storage = { calls: [], setItem(key, value) { this.calls.push([key, value]); } };
  const motion = {
    calls: [],
    reduced: () => true,
    system: () => false,
    watch: (fn) => fn,
    set(next) { this.calls.push(next); },
  };
  const sound = { calls: [], setEnabled(on) { this.calls.push(on); } };
  const chooseLang = () => {};
  const transfer = { chapter: 'ch01' };
  const prefs = createPrefs({ settings, storage, motion, sound, lang: 'en', chooseLang, transfer });
  return { settings, storage, motion, sound, prefs, chooseLang, transfer };
}

test('chooseSound updates the flag, the sound engine and saves once', () => {
  const { prefs, sound, storage } = fixture();
  assert.equal(prefs.soundOn(), true);
  prefs.chooseSound(false);
  assert.equal(prefs.soundOn(), false);
  assert.deepEqual(sound.calls, [false]);
  assert.equal(storage.calls.length, 1);
});

test('chooseMotion stores the choice, applies it and saves', () => {
  const { prefs, settings, motion, storage } = fixture();
  prefs.chooseMotion('reduce');
  assert.equal(settings.motion, 'reduce');
  assert.deepEqual(motion.calls, ['reduce']);
  assert.equal(storage.calls.length, 1);
});

test('lang, chooseLang and transfer are passed through', () => {
  const { prefs, chooseLang, transfer } = fixture();
  assert.equal(prefs.lang(), 'en');
  assert.equal(prefs.chooseLang, chooseLang);
  assert.equal(prefs.transfer, transfer);
});

test('motion queries forward to the motion module', () => {
  const { prefs } = fixture();
  assert.equal(prefs.motionReduced(), true);
  assert.equal(prefs.motionSystem(), false);
  const fn = () => {};
  assert.equal(prefs.watchMotion(fn), fn);
});
