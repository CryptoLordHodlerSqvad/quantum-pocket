import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, judgePoints, measuredPoints, scatterings } from '../../src/chapters/ch03.js';
import { runStep } from '../../src/chapters/steps.js';

const ch03 = JSON.parse(readFileSync(new URL('../../data/chapters/ch03.json', import.meta.url), 'utf8'));
const SEEDS = [1, 2, 3, 4, 5];
const LAWS = ['thomson', 'rutherford'];

const stepById = (id) => ch03.steps.find((step) => step.id === id);
const reflection = stepById('reflection');
const laws = stepById('laws');
const lawsChapter = { ...ch03, experiment: laws.experiment };

describe('chapter 3 step judge', () => {
  test('judgePoints on measured points matches judge on the hits', () => {
    for (const seed of SEEDS) {
      const hits = scatterings(lawsChapter, seed);
      const points = measuredPoints(lawsChapter, hits);
      for (const formula of LAWS) {
        assert.deepEqual(
          judgePoints(lawsChapter, points, formula),
          judge(lawsChapter, hits, formula),
        );
      }
    }
  });

  test('judgePoints without points counts zero back alphas', () => {
    assert.equal(judgePoints(lawsChapter, [], 'rutherford').count, 0);
  });

  test('the reflection step refutes Thomson when alphas come back', () => {
    for (const seed of SEEDS) {
      assert.equal(runStep(ch03, reflection, seed).holds, false);
    }
  });

  test('the laws step holds at every thickness', () => {
    for (const seed of SEEDS) {
      for (const value of laws.vary.values) {
        assert.equal(runStep(ch03, laws, seed, value).holds, true);
      }
    }
  });
});
