import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { droplets, lowerLengthCm, plateHalfCm } from '../../src/chapters/ch09-track.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch09.json');
const plate = chapter.steps.find((s) => s.id === 'plate');
const plateChapter = { ...chapter, experiment: plate.experiment };
const SEED = 1;
const JITTER_CM = 0.2;

function firstBelowPlate(points, halfCm) {
  return points.findIndex((p) => p.y < -halfCm);
}

describe('chapter 9 lead plate droplets come from the top down', () => {
  test('the first droplet is the highest one', () => {
    const points = droplets(plateChapter, SEED);
    const top = Math.max(...points.map((p) => p.y));
    assert.equal(points[0].y, top);
  });

  test('the track goes down without a step up until the plate', () => {
    const points = droplets(plateChapter, SEED);
    const halfCm = plateHalfCm(plateChapter);
    const last = firstBelowPlate(points, halfCm);
    assert.ok(last > 0);
    for (let i = 1; i <= last; i += 1) {
      assert.ok(
        points[i].y - points[i - 1].y <= JITTER_CM,
        `droplet ${i} rises by more than ${JITTER_CM} cm`,
      );
    }
  });
});

describe('chapter 9 bench droplets keep the lower half first', () => {
  test('the first droplet sits at the plate', () => {
    const points = droplets(chapter, SEED);
    const halfCm = plateHalfCm(chapter);
    assert.ok(Math.abs(points[0].y - -halfCm) <= 0.1);
  });

  test('the count is the lower half plus the upper half', () => {
    const { run, trackAboveCm } = chapter.experiment;
    const spacing = run.dropletSpacingCm;
    const lower = Math.floor(lowerLengthCm(chapter) / spacing) + 1;
    const upper = Math.floor(trackAboveCm / spacing) + 1;
    assert.equal(droplets(chapter, SEED).length, lower + upper);
  });
});
