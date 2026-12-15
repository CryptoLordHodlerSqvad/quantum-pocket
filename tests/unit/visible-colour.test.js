import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpolateStops, visibleColour } from '../../src/chapters/visible-colour.js';

test('interpolateStops maps 400 nm to violet and 645 nm to red', () => {
  assert.equal(interpolateStops(400), '#8200ff');
  assert.equal(interpolateStops(645), '#ff0000');
});

test('visibleColour returns a hex colour inside the range', () => {
  assert.match(visibleColour(656.4696, [400, 700]), /^#[0-9a-f]{6}$/);
  assert.equal(visibleColour(400, [400, 700]), '#8200ff');
});

test('visibleColour is null outside the range', () => {
  assert.equal(visibleColour(397.1236, [400, 700]), null);
  assert.equal(visibleColour(700.5, [400, 700]), null);
});
