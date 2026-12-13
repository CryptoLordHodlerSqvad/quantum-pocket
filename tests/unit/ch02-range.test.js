import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rangeInput } from '../../src/ui/explore-parts.js';

function fakeElement() {
  const listeners = {};
  return {
    listeners,
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
  };
}

const fakeDoc = { createElement: () => fakeElement() };

test('ch02 explore passes the step before the callback to rangeInput', () => {
  const source = readFileSync(new URL('../../src/ui/ch02-explore.js', import.meta.url), 'utf8');
  assert.ok(source.includes('rangeInput(doc, frequency, frequency.step, setThz)'));
});

test('rangeInput takes the step as a string and reports numeric input values', () => {
  const calls = [];
  const range = rangeInput(fakeDoc, { min: 400, max: 1200 }, 10, (v) => calls.push(v));
  assert.equal(range.step, '10');
  assert.equal(range.min, '400');
  assert.equal(range.max, '1200');
  range.value = '600';
  range.listeners.input();
  assert.deepEqual(calls, [600]);
});
