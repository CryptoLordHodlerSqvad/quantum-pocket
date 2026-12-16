import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const CHAPTER_FILE = /^ch\d{2}\.json$/;
const CALLOUT_R = 9;
const CLEARANCE = 2;
const CIRCLE = /M\s*(-?[\d.]+)[ ,](-?[\d.]+)\s*A\s*([\d.]+)[ ,][\d.]+[ ,]0[ ,]1[ ,]0[ ,](-?[\d.]+)[ ,](-?[\d.]+)/g;
const SEGMENT = /([MLH])([^A-Za-z]*)/g;
const SLOT_EXEMPTIONS = new Map([
  ['ch02.schematic.tube', 'the vacuum tube encloses the detector and the sample'],
  ['ch09.schematic.chamber', 'the front view of the chamber sits beside its side section'],
]);

const chapters = readdirSync(new URL('../../data/chapters/', import.meta.url))
  .filter((file) => CHAPTER_FILE.test(file))
  .map((file) => JSON.parse(readFileSync(new URL(`../../data/chapters/${file}`, import.meta.url), 'utf8')))
  .filter((chapter) => chapter.schematic);

const allParts = ({ schematic }) => Object.values(schematic.instruments).flatMap((inst) => inst.parts);

const numbers = (text) => (text.match(/-?[\d.]+/g) ?? []).map(Number);

function circlesOf(parts) {
  return parts.flatMap((part) =>
    part.paths.flatMap((d) =>
      [...d.matchAll(CIRCLE)].map(([, x1, y1, r, x2, y2]) => ({
        key: part.key,
        cx: (Number(x1) + Number(x2)) / 2,
        cy: (Number(y1) + Number(y2)) / 2,
        r: Number(r),
      })),
    ),
  );
}

function calloutProblems(chapter) {
  const parts = allParts(chapter);
  const circles = circlesOf(parts);
  return parts.flatMap(({ key, callout: [x, y] }) =>
    circles
      .filter((c) => Math.abs(Math.hypot(x - c.cx, y - c.cy) - c.r) < CALLOUT_R + CLEARANCE)
      .map((c) => `${key} callout is too close to the circle of ${c.key}`),
  );
}

function xCoordinates(d) {
  return [...d.matchAll(SEGMENT)].flatMap(([, cmd, args]) => {
    const values = numbers(args);
    return cmd === 'H' ? values : values.filter((_, i) => i % 2 === 0);
  });
}

function slotProblems(chapter) {
  const { instruments, schematic } = chapter;
  return instruments.flatMap(({ id, slot }) => {
    const box = schematic.slots[slot];
    return schematic.instruments[id].parts
      .filter((part) => !SLOT_EXEMPTIONS.has(part.key))
      .flatMap((part) =>
        part.paths.flatMap((d) =>
          xCoordinates(d)
            .filter((x) => x < box.x || x > box.x + box.width)
            .map((x) => `${part.key} draws x=${x} outside slot ${slot}`),
        ),
      );
  });
}

function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function boxEdges({ x, y, width, height }) {
  const corners = [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
  return corners.map((corner, i) => [corner, corners[(i + 1) % corners.length]]);
}

function edgeProblems(chapter) {
  const boxes = Object.entries(chapter.schematic.slots);
  return allParts(chapter).flatMap(({ key, callout }) =>
    boxes.flatMap(([slot, box]) => {
      const distance = Math.min(...boxEdges(box).map(([a, b]) => segmentDistance(callout, a, b)));
      return distance < CALLOUT_R + CLEARANCE
        ? [`${key} callout is ${distance.toFixed(1)} from the edge of slot ${slot}`]
        : [];
    }),
  );
}

const oneInstrument = (parts, box) => ({
  instruments: [{ id: 'fake', slot: 'fake' }],
  schematic: { slots: { fake: box }, instruments: { fake: { parts } } },
});

test('there is at least one chapter with a schematic', () => {
  assert.ok(chapters.length > 0);
});

for (const chapter of chapters) {
  test(`${chapter.id}: no callout sits on a circle of the same chapter`, () => {
    assert.deepEqual(calloutProblems(chapter), []);
  });

  test(`${chapter.id}: every part draws inside its instrument slot`, () => {
    assert.deepEqual(slotProblems(chapter), []);
  });

  test(`${chapter.id}: no callout sits on a slot edge`, () => {
    assert.deepEqual(edgeProblems(chapter), []);
  });
}

test('control: a callout at the circle radius is reported', () => {
  const chapter = oneInstrument(
    [
      { key: 'fake.near', callout: [10, 0], paths: [] },
      { key: 'fake.circle', callout: [300, 200], paths: ['M-10 0 A10 10 0 1 0 10 0 A10 10 0 1 0 -10 0 Z'] },
    ],
    { x: 0, y: 0, width: 360, height: 222 },
  );
  const problems = calloutProblems(chapter);
  assert.ok(problems.length > 0);
  assert.match(problems[0], /fake\.near .* fake\.circle/);
});

test('control: an x past the slot box is reported', () => {
  const chapter = oneInstrument(
    [{ key: 'fake.wide', callout: [10, 10], paths: ['M20 20 H150'] }],
    { x: 4, y: 18, width: 96, height: 200 },
  );
  const problems = slotProblems(chapter);
  assert.ok(problems.length > 0);
  assert.match(problems[0], /fake\.wide draws x=150 outside slot fake/);
});

test('control: a callout on a slot edge is reported', () => {
  const box = { x: 4, y: 18, width: 96, height: 200 };
  const problems = edgeProblems(oneInstrument([{ key: 'fake.edge', callout: [100, 50], paths: [] }], box));
  assert.ok(problems.length > 0);
  assert.match(problems[0], /fake\.edge/);
});

test('control: a callout away from the slot edges is not reported', () => {
  const box = { x: 4, y: 18, width: 96, height: 200 };
  assert.deepEqual(edgeProblems(oneInstrument([{ key: 'fake.inside', callout: [50, 100], paths: [] }], box)), []);
});
