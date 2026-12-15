import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  exploreCurve,
  readout,
  challengesDone,
} from '../../src/chapters/ch06-explore.js';
import { shiftedLine } from '../../src/chapters/ch06.js';

const load = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const chapter = load('../../data/chapters/ch06.json');
const golden = load('../physics/golden.json');
const TARGETS = chapter.explore.targets.map((t) => t.id);
const ANGLES = Array.from({ length: 13 }, (_, i) => i * 15);

const done = (target, angle) => challengesDone({ chapter, target, angle });

test('no challenge is done at the start (graphite, 45)', () => {
  assert.deepEqual(done('graphite', 45), []);
});

test('graphite at 90 and 180 completes right-angle and double', () => {
  assert.deepEqual(done('graphite', 90), ['right-angle']);
  assert.deepEqual(done('graphite', 180), ['double']);
});

test('heavy targets at 90 complete heavy; lead at 90 also right-angle', () => {
  assert.deepEqual(done('lead', 90), ['right-angle', 'heavy']);
  assert.ok(done('copper', 90).includes('heavy'));
  assert.ok(done('silver', 90).includes('heavy'));
  assert.ok(!done('aluminium', 90).includes('heavy'));
});

test('heavy is not done for lead away from 90', () => {
  assert.ok(!done('lead', 45).includes('heavy'));
  assert.ok(!done('lead', 135).includes('heavy'));
});

test('over every angle graphite completes right-angle only at 90 and double only at 180', () => {
  for (const angle of ANGLES) {
    const ids = done('graphite', angle);
    assert.equal(ids.includes('right-angle'), angle === 90, `right-angle at ${angle}`);
    assert.equal(ids.includes('double'), angle === 180, `double at ${angle}`);
  }
});

test('at 135 the target changes only the unshifted weight', () => {
  const reads = TARGETS.map((t) => readout(chapter, t, 135));
  for (const r of reads) {
    assert.equal(r.line, reads[0].line);
    assert.equal(r.shift, reads[0].shift);
  }
  assert.ok(readout(chapter, 'lead', 135).unshifted > readout(chapter, 'graphite', 135).unshifted);
});

test('readout shift matches the golden Compton shift at 90 degrees', () => {
  const golden90 = golden.compton.shift.cases.find((c) => c.angle === 90).value;
  const { relative } = golden.compton.shift.tolerance;
  const { shift } = readout(chapter, 'graphite', 90);
  assert.ok(Math.abs(shift - golden90) <= relative * Math.abs(golden90));
});

test('exploreCurve has 161 points and peaks on the engine lines', () => {
  const peakX = (points) => points.reduce((a, b) => (b.y > a.y ? b : a)).x;
  const graphite = exploreCurve(chapter, 'graphite', 135);
  assert.equal(graphite.length, 161);
  assert.ok(Math.abs(peakX(graphite) - shiftedLine(chapter, 135)) <= 0.05);
  assert.ok(Math.abs(peakX(exploreCurve(chapter, 'lead', 90)) - 70.8) <= 0.05);
});

test('an unknown challenge type throws a RangeError naming it', () => {
  const copy = structuredClone(chapter);
  copy.explore.challenges[0].type = 'nope';
  assert.throws(
    () => challengesDone({ chapter: copy, target: 'graphite', angle: 90 }),
    (err) => err instanceof RangeError && err.message.includes('nope'),
  );
});
