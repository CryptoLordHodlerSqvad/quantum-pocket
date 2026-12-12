import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openPlaces } from '../../src/game/bench.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const { instruments } = JSON.parse(fs.readFileSync(`${ROOT}data/chapters/ch03.json`, 'utf8'));
const firstIn = (slot) => instruments.find((item) => item.slot === slot);

test('openPlaces with nothing picked lists every free place on the rail', () => {
  const sample = firstIn('sample');
  assert.deepEqual(openPlaces({}, instruments), ['source', 'sample', 'detector', 'accessory']);
  assert.deepEqual(openPlaces({ sample: sample.id }, instruments), ['source', 'detector', 'accessory']);
});

test('openPlaces with a picked tool lists only the free place it can take', () => {
  const detector = firstIn('detector');
  assert.deepEqual(openPlaces({}, instruments, detector), ['detector']);
});

test('openPlaces leaves out a taken place even for a tool that fits it', () => {
  const [first, second] = instruments.filter((item) => item.slot === 'detector');
  assert.deepEqual(openPlaces({ detector: first.id }, instruments, second), []);
});
