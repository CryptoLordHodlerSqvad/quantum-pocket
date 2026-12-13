import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  startSetting,
  snap,
  radiusCm,
  kineticMeV,
  rangeCm,
  trackEnd,
  exploreTrack,
  challengesDone,
} from '../../src/chapters/ch09-explore.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const chapter = load('../../data/chapters/ch09.json');
const golden = load('../../tests/physics/golden.json');

test('the start setting is a positron at 15000 G and 22.5 MeV/c, frozen', () => {
  const setting = startSetting(chapter);
  assert.deepEqual(setting, { particle: 'positron', fieldGauss: 15000, momentum: 22.5 });
  assert.ok(Object.isFrozen(setting));
});

test('no challenge is done at the start', () => {
  assert.deepEqual(challengesDone(chapter, startSetting(chapter)), []);
});

test('radiusCm matches the golden 15000 G radius at 63 MeV/c', () => {
  const { value, tolerance } = golden.cloud_chamber.radius;
  const r = radiusCm({ fieldGauss: 15000, momentum: 63 });
  assert.ok(Math.abs(r - value) <= tolerance.relative * value);
});

test('radiusCm at 7500 G and 22.5 MeV/c is about 10 cm', () => {
  const r = radiusCm({ fieldGauss: 7500, momentum: 22.5 });
  assert.ok(r >= 10 && r <= 10.01);
});

test('kineticMeV of a proton and a positron at 63 MeV/c', () => {
  const proton = kineticMeV({ particle: 'proton', momentum: 63 });
  const positron = kineticMeV({ particle: 'positron', momentum: 63 });
  assert.ok(proton >= 2.11 && proton <= 2.12);
  assert.ok(positron >= 62.49 && positron <= 62.5);
});

test('rangeCm is null for a positron and a proton above the table', () => {
  assert.equal(rangeCm({ particle: 'positron', momentum: 22.5 }), null);
  assert.equal(rangeCm({ particle: 'proton', momentum: 100 }), null);
});

test('rangeCm of a proton at 22.5 MeV/c is about 0.38 cm', () => {
  const r = rangeCm({ particle: 'proton', momentum: 22.5 });
  assert.ok(r >= 0.38 && r <= 0.39);
});

test('a positron at the start reaches the glass', () => {
  const end = trackEnd(chapter, startSetting(chapter));
  assert.equal(end.stops, false);
  assert.equal(end.length, end.wall);
  assert.ok(end.wall >= 9.4 && end.wall <= 9.6);
});

test('a proton at 15000 G and 22.5 MeV/c stops after its range', () => {
  const setting = { particle: 'proton', fieldGauss: 15000, momentum: 22.5 };
  const end = trackEnd(chapter, setting);
  assert.equal(end.stops, true);
  assert.equal(end.length, rangeCm(setting));
});

test('a proton at 63 MeV/c stops after about 8 cm, the glass is above 12 cm away', () => {
  const end = trackEnd(chapter, { particle: 'proton', fieldGauss: 15000, momentum: 63 });
  assert.equal(end.stops, true);
  assert.ok(end.length >= 7.9 && end.length <= 8.1);
  assert.ok(end.wall > 12);
});

test('a positron at 1000 G and 100 MeV/c is almost a straight chord', () => {
  const end = trackEnd(chapter, { particle: 'positron', fieldGauss: 1000, momentum: 100 });
  assert.ok(end.length >= 13.9 && end.length <= 14);
});

test('exploreTrack draws 49 points from the bottom centre, turning left to the glass', () => {
  const points = exploreTrack(chapter, startSetting(chapter));
  assert.equal(points.length, 49);
  assert.deepEqual({ x: points[0].x, y: points[0].y }, { x: 0, y: -7 });
  const last = points[points.length - 1];
  assert.ok(Math.abs(Math.hypot(last.x, last.y) - 7) <= 1e-6);
  assert.ok(last.x < 0);
});

test('half-field is done at 7500 G and 22.5 MeV/c, not at 22 MeV/c', () => {
  assert.deepEqual(challengesDone(chapter, { particle: 'positron', fieldGauss: 7500, momentum: 22.5 }), ['half-field']);
  assert.deepEqual(challengesDone(chapter, { particle: 'positron', fieldGauss: 7500, momentum: 22 }), []);
});

test('weak-field is done at 2000 G and 63 MeV/c, not at 62.5 MeV/c', () => {
  assert.deepEqual(challengesDone(chapter, { particle: 'positron', fieldGauss: 2000, momentum: 63 }), ['weak-field']);
  assert.deepEqual(challengesDone(chapter, { particle: 'positron', fieldGauss: 2000, momentum: 62.5 }), []);
});

test('same-curvature is done for a proton at 15000 G and 63 MeV/c only', () => {
  assert.deepEqual(challengesDone(chapter, { particle: 'proton', fieldGauss: 15000, momentum: 63 }), ['same-curvature']);
  assert.deepEqual(challengesDone(chapter, { particle: 'positron', fieldGauss: 15000, momentum: 63 }), []);
  assert.deepEqual(challengesDone(chapter, { particle: 'proton', fieldGauss: 15000, momentum: 62.5 }), []);
});

test('challengesDone rejects a challenge of another type', () => {
  const copy = structuredClone(chapter);
  copy.explore.challenges[0].type = 'nope';
  assert.throws(() => challengesDone(copy, startSetting(copy)), { name: 'RangeError', message: /nope/ });
});

test('snap clamps and rounds the explore sliders', () => {
  assert.equal(snap(chapter.explore.momentumMeV, 22.74), 22.5);
  assert.equal(snap(chapter.explore.fieldGauss, 99999), 20000);
});
