import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateChapter } from '../../src/chapters/schema.js';
import { byPerson, createNotebook, pages } from '../../src/game/notebook.js';

const readJson = (rel) => JSON.parse(readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8'));

const item = (key) => ({ key, source: 'Source book, 1900', grade: 'documented' });

const dictionaries = {
  it: { 'ch99.title': 'Titolo', 'ch99.intro': 'Intro', 'ch99.problem': 'Problema', 'ch99.anecdote': 'A' },
  en: { 'ch99.title': 'Title', 'ch99.intro': 'Intro', 'ch99.problem': 'Problem', 'ch99.anecdote': 'A' },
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
  anecdotes: [{ ...item('ch99.anecdote'), id: 'a1', person: 'A' }],
  history: [{ ...item('ch99.history'), id: 'x1' }],
});

const dicts = {
  it: { ...dictionaries.it, 'ch99.instrument': 'S', 'ch99.h1': 'H', 'ch99.h2': 'H', 'ch99.c1': 'C', 'ch99.c2': 'C', 'ch99.history': 'S' },
  en: { ...dictionaries.en, 'ch99.instrument': 'S', 'ch99.h1': 'H', 'ch99.h2': 'H', 'ch99.c1': 'C', 'ch99.c2': 'C', 'ch99.history': 'S' },
};

const entry = (id, person) => ({ id, found: false, anecdote: { id, person }, step: 1 });

describe('byPerson', () => {
  test('groups pages by person in order of first appearance', () => {
    const groups = byPerson([entry('p1', 'A'), entry('p2', 'B'), entry('p3', 'A'), entry('p4', 'C')]);
    assert.deepEqual(groups.map((group) => group.person), ['A', 'B', 'C']);
    assert.deepEqual(groups[0].pages.map((page) => page.id), ['p1', 'p3']);
  });

  test('a single person gives one group with every page, and no pages give no group', () => {
    const groups = byPerson([entry('p1', 'A'), entry('p2', 'A')]);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].pages.length, 2);
    assert.deepEqual(byPerson([]), []);
  });
});

describe('chapter anecdote persons', () => {
  test('an anecdote without person is reported on its path', () => {
    const chapter = validChapter();
    delete chapter.anecdotes[0].person;
    const problems = validateChapter(chapter, dicts);
    assert.ok(problems.some((problem) => problem.includes('anecdotes[0].person')));
  });

  test('a blank anecdote person is reported on its path', () => {
    const chapter = validChapter();
    chapter.anecdotes[0].person = '  ';
    const problems = validateChapter(chapter, dicts);
    assert.ok(problems.some((problem) => problem.includes('anecdotes[0].person')));
  });
});

describe('real chapters group by person', () => {
  const index = readJson('data/chapters/index.json');

  test('every anecdote has a person and the groups cover all pages', () => {
    for (const { id } of index.chapters) {
      const chapter = readJson(`data/chapters/${id}.json`);
      assert.ok(chapter.anecdotes.every((anecdote) => typeof anecdote.person === 'string' && anecdote.person.trim() !== ''), id);
      const groups = byPerson(pages(chapter, createNotebook()));
      assert.ok(groups.length >= 1 && groups.length <= 5, id);
      assert.equal(groups.reduce((sum, group) => sum + group.pages.length, 0), chapter.anecdotes.length, id);
    }
  });
});
