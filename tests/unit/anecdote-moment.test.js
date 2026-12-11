import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateChapter, ANECDOTE_MOMENTS } from '../../src/chapters/schema.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));

const chapter = () => readJson('data/chapters/ch01.json');
const dictionaries = () => ({
  it: readJson('i18n/ch01.it.json'),
  en: readJson('i18n/ch01.en.json'),
});

const findVerdict = (c) => c.anecdotes.find((anecdote) => anecdote.at === 'verdict');

function mutate(change) {
  const data = chapter();
  change(data);
  return validateChapter(data, dictionaries());
}

describe('anecdote moment', () => {
  test('the real ch01 anecdotes give no problem', () => {
    assert.deepEqual(validateChapter(chapter(), dictionaries()), []);
  });

  test('an anecdote at "predict" is reported on its at path', () => {
    const problems = mutate((c) => { c.anecdotes[0].at = 'predict'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('anecdotes[0].at'));
  });

  test('a verdict anecdote without hypothesis is reported', () => {
    const problems = mutate((c) => { delete findVerdict(c).hypothesis; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('hypothesis'));
  });

  test('a verdict anecdote with an unknown hypothesis is reported', () => {
    const problems = mutate((c) => { findVerdict(c).hypothesis = 'nobody'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('hypothesis'));
  });

  test('a hypothesis on a non-verdict anecdote is reported', () => {
    const problems = mutate((c) => { c.anecdotes[0].hypothesis = 'wien'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('hypothesis'));
  });

  test('anecdotes without at and hypothesis stay valid', () => {
    const problems = mutate((c) => {
      for (const anecdote of c.anecdotes) {
        delete anecdote.at;
        delete anecdote.hypothesis;
      }
    });
    assert.deepEqual(problems, []);
  });

  test('the moments never include predict, nature or hypotheses', () => {
    for (const forbidden of ['predict', 'nature', 'hypotheses']) {
      assert.equal(ANECDOTE_MOMENTS.includes(forbidden), false);
    }
  });
});
