import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateChapter } from '../../src/chapters/schema.js';
import { stepExperiment } from '../../src/chapters/steps.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));
const readText = (rel) => fs.readFileSync(`${ROOT}${rel}`, 'utf8');

const dictionaries = () => ({
  it: readJson('i18n/ch01.it.json'),
  en: readJson('i18n/ch01.en.json'),
});

const SCENE = { id: 'thought', person: 'X', year: 1900, act: 'scene', source: 's', grade: 'told' };

function sceneChapter(extra = {}) {
  const data = readJson('data/chapters/ch01.json');
  data.steps[1] = { ...SCENE, ...extra };
  for (const step of data.steps) {
    if (step.on) step.on = step.on.filter((id) => id !== 'lummerPringsheim');
  }
  return data;
}

describe('scene step schema', () => {
  test('a scene step without law gives no problem on its path', () => {
    const problems = validateChapter(sceneChapter(), dictionaries());
    assert.equal(problems.some((problem) => problem.startsWith('steps[1]')), false);
  });

  test('a scene step with a law is reported', () => {
    const problems = validateChapter(sceneChapter({ law: 'wien' }), dictionaries());
    assert.ok(problems.includes('steps[1].law: a scene has no law'));
  });
});

describe('scene step model', () => {
  test('stepExperiment throws a RangeError for a scene step', () => {
    const chapter = readJson('data/chapters/ch01.json');
    assert.throws(() => stepExperiment(chapter, SCENE), RangeError);
  });
});

describe('scene step screen', () => {
  test('the acts module renders a scene with an argument node', () => {
    const source = readText('src/ui/steps-acts.js');
    assert.ok(source.includes('scene: sceneNodes'));
    assert.ok(source.includes('step-argument'));
    assert.ok(source.includes('.argument'));
  });

  test('the result block shows the conclusion only when the step holds a verdict', () => {
    assert.ok(readText('src/ui/steps-result.js').includes('holds !== null'));
  });
});
