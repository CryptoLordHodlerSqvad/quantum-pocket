import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SETTINGS_KEY,
  loadSettings,
  saveSettings,
} from '../../src/state/settings.js';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

function loadRaw(raw) {
  return loadSettings(fakeStorage({ [SETTINGS_KEY]: raw }));
}

test('an old save loads with lang and motion following the phone', () => {
  const loaded = loadRaw('{"version":1,"depth":"researcher","sound":false}');
  assert.deepEqual(loaded, {
    version: 1,
    depth: 'researcher',
    sound: false,
    lang: null,
    motion: null,
    benchView: null,
  });
});

test('lang and motion survive a save and load round trip', () => {
  const storage = fakeStorage();
  saveSettings(storage, { depth: 'explorer', sound: false, lang: 'en', motion: 'reduce' });
  const loaded = loadSettings(storage);
  assert.equal(loaded.depth, 'explorer');
  assert.equal(loaded.sound, false);
  assert.equal(loaded.lang, 'en');
  assert.equal(loaded.motion, 'reduce');
});

test('unknown or malformed lang and motion load as null', () => {
  const loaded = loadRaw('{"version":1,"depth":null,"sound":true,"lang":"fr","motion":"full"}');
  assert.equal(loaded.lang, null);
  assert.equal(loaded.motion, null);
  assert.equal(loadRaw('{"version":1,"lang":3,"motion":true}').lang, null);
  assert.equal(loadRaw('{"version":1,"lang":""}').lang, null);
  assert.equal(loadRaw('{"version":1,"lang":3,"motion":true}').motion, null);
});

test('empty storage gives lang null and motion null', () => {
  const loaded = loadSettings(fakeStorage());
  assert.equal(loaded.lang, null);
  assert.equal(loaded.motion, null);
});
