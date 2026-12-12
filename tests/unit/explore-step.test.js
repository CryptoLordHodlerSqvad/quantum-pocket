import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exploreStep, snapTemperature } from '../../src/chapters/explore-step.js';
import { challengeDone } from '../../src/chapters/spectrum.js';
import { nearMark } from '../../src/chapters/marks.js';
import { DEPTHS } from '../../src/i18n/t.js';

const ch01 = JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));
const { explore } = ch01;
const allDone = new Set(explore.challenges.map((c) => c.id));

function grid(step) {
  const values = [];
  for (let value = explore.min; value <= explore.max; value += step) values.push(value);
  return values;
}

test('the explore step grows from researcher to explorer', () => {
  const [explorer, enthusiast, researcher] = DEPTHS.map((depth) => exploreStep(explore, depth));
  assert.ok(explorer > enthusiast && enthusiast > researcher);
});

test('without a chosen depth the explore step is the explorer one', () => {
  assert.equal(exploreStep(explore, null), exploreStep(explore, 'explorer'));
});

test('every depth starts on its own grid and reaches both ends', () => {
  for (const depth of DEPTHS) {
    const step = exploreStep(explore, depth);
    assert.equal(snapTemperature(explore, step, explore.start), explore.start, depth);
    assert.equal(grid(step).at(-1), explore.max, depth);
  }
});

test('every challenge can be completed with the step of every depth', () => {
  for (const depth of DEPTHS) {
    const values = grid(exploreStep(explore, depth));
    for (const challenge of explore.challenges) {
      assert.ok(values.some((T) => challengeDone(challenge, T)), `${depth} ${challenge.id}`);
    }
  }
});

test('every mark lights up with the step of every depth', () => {
  for (const depth of DEPTHS) {
    const values = grid(exploreStep(explore, depth));
    for (const mark of explore.marks) {
      assert.ok(values.some((T) => nearMark(explore.marks, T, allDone)?.id === mark.id), `${depth} ${mark.id}`);
    }
  }
});

test('snapTemperature moves a value to the nearest step and keeps it in range', () => {
  assert.equal(snapTemperature(explore, 100, 1510), 1500);
  assert.equal(snapTemperature(explore, 100, 1550), 1600);
  assert.equal(snapTemperature(explore, 50, 1530), 1550);
  assert.equal(snapTemperature(explore, 10, explore.min - 40), explore.min);
  assert.equal(snapTemperature(explore, 10, explore.max + 40), explore.max);
});
