import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateChapter } from '../../src/chapters/schema.js';

const item = (key) => ({ key, source: 'Source book, 1900', grade: 'documented' });

const dicts = {
  it: { 'ch99.title': 'Titolo', 'ch99.intro': 'Intro', 'ch99.problem': 'Problema', 'ch99.instrument': 'S', 'ch99.h1': 'H', 'ch99.h2': 'H', 'ch99.c1': 'C', 'ch99.c2': 'C', 'ch99.anecdote': 'A', 'ch99.history': 'S' },
  en: { 'ch99.title': 'Title', 'ch99.intro': 'Intro', 'ch99.problem': 'Problem', 'ch99.instrument': 'S', 'ch99.h1': 'H', 'ch99.h2': 'H', 'ch99.c1': 'C', 'ch99.c2': 'C', 'ch99.anecdote': 'A', 'ch99.history': 'S' },
};

const validChapter = () => ({
  id: 'ch99',
  year: 1900,
  engine: 'test engine',
  title: item('ch99.title'),
  intro: item('ch99.intro'),
  problem: item('ch99.problem'),
  instruments: [{ ...item('ch99.instrument'), id: 'i1', slot: 'source', right: true }],
  hypotheses: [
    { ...item('ch99.h1'), id: 'h1', person: 'A', year: 1900, formula: 'e1' },
    { ...item('ch99.h2'), id: 'h2', person: 'B', year: 1901, formula: 'e1' },
  ],
  prediction: {
    choices: [
      { id: 'c1', key: 'ch99.c1', hypothesis: 'h1' },
      { id: 'c2', key: 'ch99.c2', hypothesis: null },
    ],
  },
  experiment: { source: 'Lab notes', grade: 'documented', value: 1 },
  anecdotes: [{ ...item('ch99.anecdote'), id: 'a1', person: 'A' }],
  history: [{ ...item('ch99.history'), id: 'x1' }],
  formulas: [
    { id: 'e1', text: 'E = h f', source: 'Planck, Verh. DPG 2 (1900)', grade: 'documented' },
  ],
});

describe('chapter formulas', () => {
  const formulaMutate = (change) => {
    const chapter = validChapter();
    change(chapter);
    return validateChapter(chapter, dicts);
  };

  test('a chapter with formulas referenced by its hypotheses has no problems', () => {
    assert.deepEqual(validateChapter(validChapter(), dicts), []);
  });

  test('a formula without source is reported on its path', () => {
    const problems = formulaMutate((c) => { delete c.formulas[0].source; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('formulas[0].source'));
  });

  test('a hypothesis citing an unknown formula is reported on its path', () => {
    const problems = formulaMutate((c) => { c.hypotheses[0].formula = 'nope'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes('unknown formula'));
  });
});
