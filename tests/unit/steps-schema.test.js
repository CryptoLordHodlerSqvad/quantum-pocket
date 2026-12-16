import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateChapter } from '../../src/chapters/schema.js';
import { passedBy, unlockedBy } from '../../src/game/notebook.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));

const chapter = () => readJson('data/chapters/ch01.json');
const dictionaries = () => ({
  it: readJson('i18n/ch01.it.json'),
  en: readJson('i18n/ch01.en.json'),
});

function mutate(change) {
  const data = chapter();
  change(data);
  return validateChapter(data, dictionaries());
}

const STEP_PAGES = ['ch01/beckmann', 'ch01/wien-necessary', 'ch01/same-session'];

describe('chapter steps', () => {
  test('the real ch01 steps give no problem', () => {
    assert.deepEqual(validateChapter(chapter(), dictionaries()), []);
  });

  test('a chapter without steps validates', () => {
    const problems = mutate((c) => {
      delete c.steps;
      for (const a of c.anecdotes) delete a.step;
    });
    assert.deepEqual(problems, []);
  });

  test('a choose step without vary is reported on its path', () => {
    const problems = mutate((c) => { delete c.steps[1].vary; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].startsWith('steps[1].vary'));
  });

  test('an overlay step on a later step is reported', () => {
    const problems = mutate((c) => { c.steps[3].on = ['planck']; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].startsWith('steps[3].on'));
  });

  test('an unknown act is reported', () => {
    const problems = mutate((c) => { c.steps[0].act = 'dance'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].startsWith('steps[0].act'));
  });

  test('a bench step law that is not a hypothesis id is reported', () => {
    const problems = mutate((c) => { c.steps[2].law = 'nobody'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].startsWith('steps[2].law'));
  });

  test('two steps with the same id are reported as duplicates', () => {
    const problems = mutate((c) => { c.steps[1].id = 'paschen'; });
    assert.ok(problems.some((problem) => problem.includes('duplicate id "paschen"')));
  });

  test('an anecdote with both step and at is reported', () => {
    const problems = mutate((c) => { c.anecdotes[0].at = 'verdict'; c.anecdotes[0].hypothesis = 'wien'; });
    assert.deepEqual(problems, ['anecdotes[0]: step and at together']);
  });

  test('an anecdote with an unknown step is reported', () => {
    const problems = mutate((c) => { c.anecdotes[0].step = 'nowhere'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].startsWith('anecdotes[0].step'));
  });
});

describe('step pages', () => {
  const ch01 = chapter();

  test('unlockedBy a step id opens the pages of that step', () => {
    assert.deepEqual(unlockedBy(ch01, 'step', 'rubensKurlbaum'), ['ch01/beckmann']);
    assert.deepEqual(unlockedBy(ch01, 'step', 'planck'), ['ch01/wien-necessary', 'ch01/same-session']);
  });

  test('history never unlocks a step page', () => {
    const history = unlockedBy(ch01, 'history', null);
    for (const id of STEP_PAGES) assert.equal(history.includes(id), false, id);
  });

  test('passedBy counts completed steps', () => {
    const three = passedBy(ch01, { stage: 'hypotheses', step: 3 });
    assert.ok(three.includes('ch01/beckmann'));
    assert.equal(three.includes('ch01/same-session'), false);
    const five = passedBy(ch01, { stage: 'hypotheses', step: 5 });
    assert.ok(five.includes('ch01/beckmann') && five.includes('ch01/same-session'));
    const none = passedBy(ch01, { stage: 'hypotheses' });
    for (const id of STEP_PAGES) assert.equal(none.includes(id), false, id);
  });
});
