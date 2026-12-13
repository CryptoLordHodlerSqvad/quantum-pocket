import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PROTON_REST_ENERGY_MEV, kineticFromMomentum } from '../../src/engine/cloud-chamber.js';
import {
  DEG,
  arcPoint,
  arcPoints,
  chamberRadiusCm,
  crossing,
  droplets,
  exitLength,
  hypothesisPath,
  lowerArc,
  lowerLengthCm,
  markPath,
  momentumAbove,
  momentumBelow,
  plateHalfCm,
  protonKineticMeV,
  protonRangeCm,
  radiusAboveCm,
  radiusBelowCm,
  trackPath,
  upperArc,
} from '../../src/chapters/ch09-track.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch09.json');
const golden = await readJson('../../tests/physics/golden.json');
const CHAMBER = golden.cloud_chamber;
const RANGE = golden.range_air;
const DISTANCE = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const nearestDistance = (p, points) => Math.min(...points.map((q) => DISTANCE(p, q)));

describe('chapter 9 momenta and radii against the golden values', () => {
  test('the momenta above and below match the Anderson cases', () => {
    const [below, above] = CHAMBER.anderson.cases;
    const tol = CHAMBER.anderson.tolerance.relative;
    assert.ok(Math.abs(momentumBelow(chapter) - below.momentum) <= below.momentum * tol);
    assert.ok(Math.abs(momentumAbove(chapter) - above.momentum) <= above.momentum * tol);
  });

  test('the proton kinetic energy above the plate matches the golden value', () => {
    const above = CHAMBER.anderson.cases[1];
    const kinetic = kineticFromMomentum(momentumAbove(chapter), PROTON_REST_ENERGY_MEV);
    assert.equal(kinetic, protonKineticMeV(chapter));
    assert.ok(
      Math.abs(kinetic - above.proton_kinetic) <= above.proton_kinetic * CHAMBER.anderson.tolerance.relative,
    );
  });

  test('the radii are 14 cm below and 5 cm above', () => {
    assert.ok(Math.abs(radiusBelowCm(chapter) - 14) <= 1e-9);
    assert.ok(Math.abs(radiusAboveCm(chapter) - 5) <= 1e-9);
  });

  test('the proton range matches the golden range and is under half a centimetre', () => {
    const golden384 = RANGE.anderson_proton;
    const range = protonRangeCm(chapter);
    assert.ok(Math.abs(range - golden384.value) <= golden384.value * golden384.tolerance.relative);
    assert.ok(range < 0.5);
  });

  test('the chamber radius is 7 cm and the plate half-thickness 0.3 cm', () => {
    assert.equal(chamberRadiusCm(chapter), 7);
    assert.equal(plateHalfCm(chapter), 0.3);
  });
});

describe('chapter 9 arcs', () => {
  test('a quarter turn of radius 2 goes up and left counterclockwise, up and right clockwise', () => {
    const p = arcPoint({ x: 0, y: 0, dx: 0, dy: 1, radius: 2, turn: 1 }, Math.PI);
    assert.ok(Math.abs(p.x + 2) <= 1e-12 && Math.abs(p.y - 2) <= 1e-12);
    const q = arcPoint({ x: 0, y: 0, dx: 0, dy: 1, radius: 2, turn: -1 }, Math.PI);
    assert.ok(Math.abs(q.x - 2) <= 1e-12 && Math.abs(q.y - 2) <= 1e-12);
  });

  test('the points of the upper arc stay 5 cm from its centre', () => {
    const arc = upperArc(chapter);
    const cx = arc.x - arc.turn * arc.radius * arc.dy;
    const cy = arc.y + arc.turn * arc.radius * arc.dx;
    for (const p of arcPoints(arc, 3)) {
      assert.ok(Math.abs(Math.hypot(p.x - cx, p.y - cy) - 5) <= 1e-9);
    }
  });

  test('arcPoints returns samples + 1 points, starting at the arc start', () => {
    const arc = { x: 1, y: 2, dx: 1, dy: 0, radius: 3, turn: 1 };
    const points = arcPoints(arc, 1, 4);
    assert.equal(points.length, 5);
    assert.deepEqual({ x: points[0].x, y: points[0].y }, { x: 1, y: 2 });
  });

  test('a nearly straight arc leaves a circle of radius 7 after a chord of 14 cm', () => {
    const length = exitLength({ x: 0, y: -7, dx: 0, dy: 1, radius: 1e6, turn: 1 }, 7);
    assert.ok(Math.abs(length - 14) <= 1e-3);
  });

  test('a small circle never reaches the wall', () => {
    assert.equal(exitLength({ x: 0, y: 0, dx: 0, dy: 1, radius: 1, turn: 1 }, 7), null);
  });
});

describe('chapter 9 crossing and track', () => {
  test('the crossing has the tilt, the plate edges and the offset of the data', () => {
    const c = crossing(chapter);
    assert.equal(c.dx, Math.sin(12.5 * DEG));
    assert.equal(c.high.y, 0.3);
    assert.equal(c.low.y, -0.3);
    assert.ok(Math.abs((c.high.x + c.low.x) / 2 - -0.5) <= 1e-12);
  });

  test('the lower arc leaves the chamber after about 6.5 cm', () => {
    const length = lowerLengthCm(chapter);
    assert.ok(length > 6.4 && length < 6.7);
    const p = arcPoint(lowerArc(chapter), length);
    assert.ok(Math.abs(Math.hypot(p.x, p.y) - 7) <= 1e-6);
  });

  test('the track is 98 points from the chamber edge across the plate to the upper end', () => {
    const track = trackPath(chapter);
    assert.equal(track.length, 98);
    assert.ok(Math.abs(Math.hypot(track[0].x, track[0].y) - 7) <= 1e-6);
    assert.ok(Math.abs(track[48].x - crossing(chapter).low.x) <= 1e-12);
    assert.ok(Math.abs(track[48].y - crossing(chapter).low.y) <= 1e-12);
    assert.ok(Math.abs(track[49].x - crossing(chapter).high.x) <= 1e-12);
    assert.ok(Math.abs(track[49].y - crossing(chapter).high.y) <= 1e-12);
    const end = arcPoint(upperArc(chapter), 5);
    assert.deepEqual(track.at(-1), end);
    assert.ok(Math.hypot(end.x, end.y) < 7);
    assert.ok(Math.abs(end.x + 1.77) < 0.01 && Math.abs(end.y - 4.91) < 0.01);
    assert.ok(radiusAboveCm(chapter) < radiusBelowCm(chapter));
  });

  test('the electron path is the positive path mirrored in y', () => {
    const positive = trackPath(chapter);
    const electron = hypothesisPath(chapter, 'electron');
    assert.equal(electron.length, positive.length);
    positive.forEach((p, i) => {
      assert.equal(electron[i].x, p.x);
      assert.equal(electron[i].y, -p.y);
    });
  });

  test('the proton path ends at its range along the upper arc, near the plate', () => {
    const path = hypothesisPath(chapter, 'proton');
    const end = path.at(-1);
    assert.deepEqual(end, arcPoint(upperArc(chapter), protonRangeCm(chapter)));
    assert.ok(DISTANCE(end, crossing(chapter).high) < 0.5);
  });

  test('an unknown hypothesis gives an empty path', () => {
    assert.equal(hypothesisPath(chapter, 'nope').length, 0);
  });

  test('the mark path has 49 points ending at the given length', () => {
    const mark = markPath(chapter, 2);
    assert.equal(mark.length, 49);
    assert.deepEqual(mark.at(-1), arcPoint(upperArc(chapter), 2));
  });
});

describe('chapter 9 droplets', () => {
  test('78 droplets, the same for the same seed and different for another', () => {
    const drops = droplets(chapter, 7);
    assert.equal(drops.length, 78);
    assert.deepEqual(drops, droplets(chapter, 7));
    assert.notDeepEqual(drops, droplets(chapter, 8));
  });

  test('each droplet is near the track and inside the chamber', () => {
    const track = trackPath(chapter);
    for (const d of droplets(chapter, 7)) {
      assert.ok(nearestDistance(d, track) < 0.2);
      assert.ok(Math.hypot(d.x, d.y) < 7.1);
    }
  });
});
