import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateChapter } from '../../src/chapters/schema.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));

const item = (key) => ({ key, source: 'Source book, 1900', grade: 'documented' });

const dictionaries = {
  it: { 'ch99.title': 'Titolo', 'ch99.intro': 'Intro', 'ch99.problem': 'Problema' },
  en: { 'ch99.title': 'Title', 'ch99.intro': 'Intro', 'ch99.problem': 'Problem' },
};

const validChapter = () => ({
  id: 'ch99',
  year: 1900,
  engine: 'test engine',
  title: item('ch99.title'),
  intro: item('ch99.intro'),
  problem: item('ch99.problem'),
  instruments: [{ ...item('ch99.instrument'), id: 'i1', right: true }],
  hypotheses: [
    { ...item('ch99.h1'), id: 'h1', person: 'A', year: 1900, formula: 'E = h f' },
    { ...item('ch99.h2'), id: 'h2', person: 'B', year: 1901, formula: 'E = 0' },
  ],
  prediction: {
    choices: [
      { id: 'c1', key: 'ch99.c1', hypothesis: 'h1' },
      { id: 'c2', key: 'ch99.c2', hypothesis: null },
    ],
  },
  experiment: { source: 'Lab notes', grade: 'documented', value: 1 },
  anecdotes: [{ ...item('ch99.anecdote'), id: 'a1' }],
  history: [{ ...item('ch99.history'), id: 'x1' }],
});

const withKeys = () => ({
  it: { ...dictionaries.it, 'ch99.instrument': 'S', 'ch99.h1': 'H', 'ch99.h2': 'H', 'ch99.c1': 'C', 'ch99.c2': 'C', 'ch99.anecdote': 'A', 'ch99.history': 'S' },
  en: { ...dictionaries.en, 'ch99.instrument': 'S', 'ch99.h1': 'H', 'ch99.h2': 'H', 'ch99.c1': 'C', 'ch99.c2': 'C', 'ch99.anecdote': 'A', 'ch99.history': 'S' },
});

const dicts = withKeys();

function mutate(change, dicts2 = dicts) {
  const chapter = validChapter();
  change(chapter);
  return validateChapter(chapter, dicts2);
}

describe('chapter schema', () => {
  test('a valid chapter has no problems', () => {
    assert.deepEqual(validateChapter(validChapter(), dicts), []);
  });

  test('a missing anecdote source is reported on its path', () => {
    const problems = mutate((c) => delete c.anecdotes[0].source);
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('anecdotes[0].source'));
  });

  test('a grade "to verify" is reported on its path', () => {
    const problems = mutate((c) => { c.hypotheses[0].grade = 'to verify'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('hypotheses[0].grade'));
  });

  test('a grade "rumour" is reported on its path', () => {
    const problems = mutate((c) => { c.title.grade = 'rumour'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('title.grade'));
  });

  test('a view "now" is reported on its path', () => {
    const problems = mutate((c) => { c.intro.view = 'now'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('intro.view'));
  });

  test('a translation "yes" is reported on its path', () => {
    const problems = mutate((c) => { c.history[0].translation = 'yes'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('history[0].translation'));
  });

  test('a choice pointing at an unknown hypothesis is reported on its path', () => {
    const problems = mutate((c) => { c.prediction.choices[0].hypothesis = 'nope'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('prediction.choices[0].hypothesis'));
  });

  test('a key missing from en is reported', () => {
    const broken = { it: dicts.it, en: { ...dicts.en } };
    delete broken.en['ch99.title'];
    const problems = validateChapter(validChapter(), broken);
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('en'));
  });

  test('an id not matching chNN is reported', () => {
    const problems = mutate((c) => { c.id = 'chapter1'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('id'));
  });

  test('an empty chapter reports problems without throwing', () => {
    const problems = validateChapter({}, { it: {}, en: {} });
    assert.ok(Array.isArray(problems));
    assert.ok(problems.length > 0);
  });

  test('every real chapter file validates against its i18n files', () => {
    const dir = `${ROOT}data/chapters`;
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
    for (const file of files) {
      const chapter = readJson(`data/chapters/${file}`);
      const dictionariesForChapter = {
        it: readJson(`i18n/${chapter.id}.it.json`),
        en: readJson(`i18n/${chapter.id}.en.json`),
      };
      assert.equal(chapter.id, file.replace(/\.json$/, ''));
      assert.deepEqual(validateChapter(chapter, dictionariesForChapter), [], file);
    }
  });
});
