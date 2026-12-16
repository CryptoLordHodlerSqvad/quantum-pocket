import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SETTINGS_KEY,
  loadSettings,
  saveSettings,
} from '../../src/state/settings.js';
import { createPrefs } from '../../src/ui/prefs.js';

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

test('empty storage gives benchView null', () => {
  assert.equal(loadSettings(fakeStorage()).benchView, null);
});

test('benchView 3d and schematic survive a save and load round trip', () => {
  for (const view of ['3d', 'schematic']) {
    const storage = fakeStorage();
    saveSettings(storage, { depth: null, sound: true, lang: null, motion: null, benchView: view });
    assert.equal(loadSettings(storage).benchView, view);
  }
});

test('unknown, malformed or missing benchView loads as null', () => {
  assert.equal(loadRaw('{"version":1,"benchView":"flat"}').benchView, null);
  assert.equal(loadRaw('{"version":1,"benchView":3}').benchView, null);
  assert.equal(loadRaw('{"version":1,"benchView":""}').benchView, null);
  assert.equal(loadRaw('{"version":1}').benchView, null);
});

test('createPrefs reads null as schematic and chooseBenchView saves 3d', () => {
  const settings = { sound: true, benchView: null };
  const storage = { calls: [], setItem(key, value) { this.calls.push([key, value]); } };
  const prefs = createPrefs({
    settings,
    storage,
    motion: { reduced: () => false, system: () => false, watch: (fn) => fn, set() {} },
    sound: { setEnabled() {} },
    lang: 'en',
    chooseLang: () => {},
    transfer: {},
  });
  assert.equal(prefs.benchView(), 'schematic');
  prefs.chooseBenchView('3d');
  assert.equal(prefs.benchView(), '3d');
  assert.equal(storage.calls.length, 1);
  assert.equal(JSON.parse(storage.calls[0][1]).benchView, '3d');
});
