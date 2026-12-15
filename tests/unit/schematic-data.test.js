import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { railSlots } from '../../src/game/bench.js';

const CHAPTER_FILE = /^ch\d{2}\.json$/;
const LANGS = ['en', 'it'];

const chapters = readdirSync(new URL('../../data/chapters/', import.meta.url))
  .filter((file) => CHAPTER_FILE.test(file))
  .map((file) => JSON.parse(readFileSync(new URL(`../../data/chapters/${file}`, import.meta.url), 'utf8')))
  .filter((chapter) => chapter.schematic);

const dictionaries = Object.fromEntries(
  chapters.map(({ id }) => [
    id,
    LANGS.map((lang) => JSON.parse(readFileSync(new URL(`../../i18n/${id}.${lang}.json`, import.meta.url), 'utf8'))),
  ]),
);

const inside = ([x, y], [vx, vy, w, h]) => x >= vx && y >= vy && x <= vx + w && y <= vy + h;

const overlap = (a, b) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('there is at least one chapter with a schematic', () => {
  assert.ok(chapters.length > 0);
});

for (const chapter of chapters) {
  const { id, instruments, schematic } = chapter;
  const parts = Object.values(schematic.instruments).flatMap((inst) => inst.parts);
  const dims = Object.values(schematic.instruments).flatMap((inst) => inst.dimensions);
  const boxes = Object.values(schematic.slots);

  test(`${id}: every instrument has a schematic entry and no extra entry`, () => {
    assert.deepEqual(
      Object.keys(schematic.instruments).sort(),
      instruments.map((instrument) => instrument.id).sort(),
    );
  });

  test(`${id}: slots equal the rail slots of the instruments`, () => {
    assert.deepEqual(new Set(Object.keys(schematic.slots)), new Set(railSlots(instruments)));
  });

  test(`${id}: every label, scale and part key exists in both languages`, () => {
    const keys = [schematic.label, schematic.scale, ...parts.map((part) => part.key)];
    for (const dictionary of dictionaries[id]) {
      for (const key of keys) assert.ok(key in dictionary, `${key} missing`);
    }
  });

  test(`${id}: every dimension has one of x or y and numeric from, to, cm`, () => {
    for (const dim of dims) {
      const axes = [dim.x, dim.y].filter((value) => typeof value === 'number');
      assert.equal(axes.length, 1, JSON.stringify(dim));
      for (const field of ['from', 'to', 'cm']) assert.equal(typeof dim[field], 'number', `${field} in ${JSON.stringify(dim)}`);
    }
  });

  test(`${id}: every callout and slot box lies inside the viewBox`, () => {
    for (const part of parts) assert.ok(inside(part.callout, schematic.viewBox), part.key);
    for (const box of boxes) {
      assert.ok(inside([box.x, box.y], schematic.viewBox), JSON.stringify(box));
      assert.ok(inside([box.x + box.width, box.y + box.height], schematic.viewBox), JSON.stringify(box));
    }
  });

  test(`${id}: slot boxes do not overlap`, () => {
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) assert.ok(!overlap(boxes[i], boxes[j]), `${i} and ${j}`);
    }
  });
}
