import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expectedGap } from '../e2e/helpers/gap.js';

test('expected gap sentence in Italian', () => {
  assert.equal(expectedGap('it', 'wien', 7), 'Scarto più grande a 1474 °C: misurato 1,51, Wilhelm Wien prevede 1,12.');
});

test('expected gap sentence in English', () => {
  assert.equal(expectedGap('en', 'wien', 7), 'Largest gap at 1,474 °C: measured 1.51, Wilhelm Wien predicts 1.12.');
});

test('expected gap sentence depends on the seed', () => {
  assert.notEqual(expectedGap('en', 'wien', 8), expectedGap('en', 'wien', 7));
});

test('unknown hypothesis throws RangeError', () => {
  assert.throws(() => expectedGap('en', 'nobody', 7), RangeError);
});
