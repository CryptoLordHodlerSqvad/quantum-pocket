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

const PAPER = { id: 'report', person: 'X', year: 1900, act: 'paper', law: 'wien', paper: { holds: true }, source: 's', grade: 'told' };

function paperChapter(extra = {}) {
  const data = readJson('data/chapters/ch01.json');
  data.steps[1] = { ...PAPER, ...extra };
  for (const step of data.steps) {
    if (step.on) step.on = step.on.filter((id) => id !== 'lummerPringsheim');
  }
  return data;
}

function betWithPaperChapter() {
  const data = readJson('data/chapters/ch01.json');
  const bet = data.steps.find((step) => step.act === 'bet');
  data.steps[1] = { ...bet, id: 'betPaper', paper: { holds: true } };
  for (const step of data.steps) {
    if (step.on) step.on = step.on.filter((id) => id !== 'lummerPringsheim');
  }
  return data;
}

describe('paper step schema', () => {
  test('a paper step with a boolean holds gives no problem on its path', () => {
    const problems = validateChapter(paperChapter(), dictionaries());
    assert.equal(problems.some((problem) => problem.startsWith('steps[1]')), false);
  });

  test('a paper step without paper is reported', () => {
    const problems = validateChapter(paperChapter({ paper: undefined }), dictionaries());
    assert.ok(problems.some((problem) => problem.startsWith('steps[1].paper')));
  });

  test('a paper step whose holds is not a boolean is reported', () => {
    const problems = validateChapter(paperChapter({ paper: { holds: 'yes' } }), dictionaries());
    assert.ok(problems.some((problem) => problem.startsWith('steps[1].paper')));
  });

  test('a bet step with paper is reported', () => {
    const problems = validateChapter(betWithPaperChapter(), dictionaries());
    assert.ok(problems.includes('steps[1].paper: only a paper step has paper'));
  });
});

describe('paper step model', () => {
  test('stepExperiment throws a RangeError for a paper step', () => {
    const chapter = readJson('data/chapters/ch01.json');
    assert.throws(() => stepExperiment(chapter, PAPER), RangeError);
  });
});

describe('paper step screen', () => {
  test('the acts module renders a paper step as a reported result', () => {
    const source = readText('src/ui/steps-acts.js');
    assert.ok(source.includes('paper: paperNodes'));
    assert.ok(source.includes('step-paper'));
    assert.ok(source.includes('step-reported'));
    assert.ok(source.includes("'steps.paper'"));
    assert.ok(source.includes('step.paper.holds'));
  });

  test('the paper label is translated in both languages', () => {
    for (const lang of ['en', 'it']) {
      const text = readJson(`i18n/ui.${lang}.json`)['steps.paper'];
      assert.equal(typeof text, 'string');
      assert.ok(text.length > 0);
    }
  });
});
