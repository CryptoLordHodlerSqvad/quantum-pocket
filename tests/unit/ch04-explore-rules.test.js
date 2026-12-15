import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { vacuumWavelengthNm, HYDROGEN } from '../../src/engine/hydrogen.js';
import {
  seriesOf,
  startSeries,
  upperBounds,
  clampUpper,
  regionOf,
  lineKey,
  challengesDone,
} from '../../src/chapters/ch04-levels.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const chapter = load('../../data/chapters/ch04.json');
const visible = load('../../data/physics/light.json');
const visibleRange = [visible.visible_min_wavelength.value, visible.visible_max_wavelength.value];

const nmOf = (upper, lower) => vacuumWavelengthNm(upper, lower, HYDROGEN);
const seriesIds = chapter.explore.series.map((s) => s.id);
const visibleKeys = () => {
  const keys = [];
  for (const { lower } of chapter.explore.series) {
    for (let upper = lower + 1; upper <= chapter.explore.upper.max; upper += 1) {
      if (regionOf(nmOf(upper, lower), visibleRange) === 'visible') keys.push(lineKey(lower, upper));
    }
  }
  return keys;
};

test('startSeries is balmer and seriesOf finds series by id', () => {
  assert.equal(startSeries(chapter), 'balmer');
  assert.equal(seriesOf(chapter, 'paschen').lower, 3);
  assert.throws(() => seriesOf(chapter, 'nope'), RangeError);
});

test('upperBounds and clampUpper keep the upper level in range', () => {
  assert.deepEqual(upperBounds(chapter, 3), { min: 4, max: 40 });
  assert.equal(clampUpper(chapter, 3, 2), 4);
  assert.equal(clampUpper(chapter, 2, 99), 40);
});

test('regionOf places the Lyman, Balmer and Paschen examples', () => {
  assert.equal(regionOf(nmOf(2, 1), visibleRange), 'ultraviolet');
  assert.equal(regionOf(nmOf(3, 2), visibleRange), 'visible');
  assert.equal(regionOf(nmOf(4, 3), visibleRange), 'infrared');
});

test('only Balmer 3 to 6 are visible over all series and upper levels', () => {
  assert.deepEqual(visibleKeys(), ['2-3', '2-4', '2-5', '2-6']);
});

test('visibleLines needs four visible lines', () => {
  const four = new Set(['2-3', '2-4', '2-5', '2-6']);
  const three = new Set(['2-3', '2-4', '2-5']);
  const ids = (seen) =>
    challengesDone({ chapter, lower: 2, upper: 3, seen, visible: visibleRange });
  assert.ok(ids(four).includes('visible'));
  assert.ok(!ids(three).includes('visible'));
});

test('balmerBelowVisible is done only for Balmer 7 to 2', () => {
  const done = (lower, upper) =>
    challengesDone({ chapter, lower, upper, seen: new Set(), visible: visibleRange }).includes(
      'ultraviolet',
    );
  assert.ok(done(2, 7));
  assert.ok(!done(2, 6));
  for (const id of seriesIds) {
    const { lower } = seriesOf(chapter, id);
    assert.ok(!done(lower, lower + 1));
  }
});

test('nearSeriesLimit is done for Balmer 18 to 2 only', () => {
  const done = (lower, upper) =>
    challengesDone({ chapter, lower, upper, seen: new Set(), visible: visibleRange }).includes(
      'limit',
    );
  assert.ok(done(2, 18));
  assert.ok(!done(2, 17));
  assert.ok(!done(3, 18));
});
