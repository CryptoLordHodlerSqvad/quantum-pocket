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

const throwingStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('full');
  },
};

test('saved depth survives a load with version 1', () => {
  const storage = fakeStorage();
  assert.equal(saveSettings(storage, { depth: 'researcher' }), true);
  const loaded = loadSettings(storage);
  assert.equal(loaded.depth, 'researcher');
  assert.equal(loaded.version, 1);
});

test('empty storage gives depth null', () => {
  assert.equal(loadSettings(fakeStorage()).depth, null);
});

test('missing storage gives defaults and save reports false', () => {
  assert.equal(loadSettings(null).depth, null);
  assert.equal(loadSettings(undefined).depth, null);
  assert.equal(saveSettings(null, { depth: 'explorer' }), false);
});

test('invalid stored values give depth null', () => {
  const cases = ['not json', '{"version":2,"depth":"explorer"}', '{"version":1,"depth":"wizard"}'];
  for (const raw of cases) {
    assert.equal(loadSettings(fakeStorage({ [SETTINGS_KEY]: raw })).depth, null, raw);
  }
});

test('throwing storage never throws and reports failure', () => {
  assert.equal(loadSettings(throwingStorage).depth, null);
  assert.equal(saveSettings(throwingStorage, { depth: 'explorer' }), false);
});

test('sound false survives a round trip', () => {
  const storage = fakeStorage();
  assert.equal(saveSettings(storage, { depth: 'explorer', sound: false }), true);
  assert.equal(loadSettings(storage).sound, false);
});

test('an old object without the sound key loads with sound on', () => {
  const raw = '{"version":1,"depth":"explorer"}';
  const loaded = loadSettings(fakeStorage({ [SETTINGS_KEY]: raw }));
  assert.equal(loaded.sound, true);
  assert.equal(loaded.depth, 'explorer');
});

test('sound survives when depth is not chosen yet', () => {
  const raw = '{"version":1,"depth":null,"sound":false}';
  const loaded = loadSettings(fakeStorage({ [SETTINGS_KEY]: raw }));
  assert.equal(loaded.depth, null);
  assert.equal(loaded.sound, false);
});

test('an unknown depth resets only depth and keeps sound', () => {
  const raw = '{"version":1,"depth":"wizard","sound":false}';
  const loaded = loadSettings(fakeStorage({ [SETTINGS_KEY]: raw }));
  assert.equal(loaded.depth, null);
  assert.equal(loaded.sound, false);
});
