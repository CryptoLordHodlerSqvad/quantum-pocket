import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beamColour, isUltraviolet } from '../../src/chapters/ch02.js';

test('beamColour shows the deep red end (749.5 nm at 400 THz)', () => {
  assert.notEqual(beamColour(400), null);
});

test('beamColour is null beyond the deep red end (751 nm at 399 THz)', () => {
  assert.equal(beamColour(399), null);
});

test('isUltraviolet is true for 394 nm (760 THz)', () => {
  assert.equal(isUltraviolet(760), true);
});

test('isUltraviolet is false for 405 nm (740 THz) and 714 nm (420 THz)', () => {
  assert.equal(isUltraviolet(740), false);
  assert.equal(isUltraviolet(420), false);
});
