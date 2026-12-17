import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ONBOARDING_KEY, loadOnboarding, saveOnboarding } from '../../src/state/onboarding.js';

function fakeStorage(entries = new Map()) {
  return {
    getItem: (key) => (entries.has(key) ? entries.get(key) : null),
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: (key) => entries.delete(key),
    entries,
  };
}

const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };

test('an absent onboarding key loads as null', () => {
  assert.equal(loadOnboarding(fakeStorage()), null);
});

test('guide and done round-trip through the onboarding key', () => {
  for (const value of ['guide', 'done']) {
    const storage = fakeStorage();
    saveOnboarding(storage, value);
    assert.equal(storage.entries.get(ONBOARDING_KEY), value);
    assert.equal(loadOnboarding(storage), value);
  }
});

test('an unknown stored value loads as null', () => {
  const storage = fakeStorage(new Map([[ONBOARDING_KEY, 'other']]));
  assert.equal(loadOnboarding(storage), null);
});

test('saving null removes the key', () => {
  const storage = fakeStorage(new Map([[ONBOARDING_KEY, 'done']]));
  saveOnboarding(storage, null);
  assert.equal(storage.entries.has(ONBOARDING_KEY), false);
});

test('saving a value outside the onboarding states throws a RangeError', () => {
  assert.throws(() => saveOnboarding(fakeStorage(), 'x'), RangeError);
});

test('a storage that throws on read loads as done', () => {
  assert.equal(loadOnboarding(throwing), 'done');
});

test('a storage that throws on write does not throw', () => {
  assert.doesNotThrow(() => saveOnboarding(throwing, 'done'));
});

test('a missing storage (null or undefined) loads as done', () => {
  assert.equal(loadOnboarding(null), 'done');
  assert.equal(loadOnboarding(undefined), 'done');
});
