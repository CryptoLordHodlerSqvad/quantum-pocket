import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateChapter } from '../../src/chapters/schema.js';
import { loadChapter } from '../../src/chapters/loader.js';
import { SUPPORTED } from '../../src/i18n/lang.js';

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

function fakeFetch(files) {
  const requests = [];
  const fetchFn = async (url) => {
    const key = String(url).split('/').slice(-2).join('/');
    requests.push(key);
    if (!Object.hasOwn(files, key)) return { ok: false, status: 404 };
    return { ok: true, status: 200, json: async () => structuredClone(files[key]) };
  };
  return { fetchFn, requests };
}

function chapterFiles(chapter = validChapter()) {
  return {
    'chapters/ch99.json': chapter,
    'i18n/ch99.it.json': dicts.it,
    'i18n/ch99.en.json': dicts.en,
  };
}

describe('loadChapter', () => {
  test('a valid chapter resolves to its data and texts', async () => {
    const { fetchFn, requests } = fakeFetch(chapterFiles());
    const loaded = await loadChapter('ch99', fetchFn);
    assert.deepEqual(loaded.chapter, validChapter());
    assert.deepEqual(loaded.dictionaries, dicts);
    assert.equal(requests.length, 1 + SUPPORTED.length);
  });

  test('a chapter with an anecdote without source is refused', async () => {
    const chapter = validChapter();
    delete chapter.anecdotes[0].source;
    const { fetchFn } = fakeFetch(chapterFiles(chapter));
    await assert.rejects(loadChapter('ch99', fetchFn), (error) =>
      error instanceof Error &&
      error.message.includes('invalid chapter ch99') &&
      error.message.includes('anecdotes[0].source'),
    );
  });

  test('a missing en text file is reported with its status', async () => {
    const files = chapterFiles();
    delete files['i18n/ch99.en.json'];
    const { fetchFn } = fakeFetch(files);
    await assert.rejects(loadChapter('ch99', fetchFn), (error) => error.message.includes('404'));
  });

  test('an id outside chNN is refused before any request', async () => {
    const { fetchFn, requests } = fakeFetch(chapterFiles());
    await assert.rejects(loadChapter('../x', fetchFn), RangeError);
    assert.equal(requests.length, 0);
  });
});

const withFormulas = () => {
  const chapter = validChapter();
  chapter.hypotheses.forEach((hypothesis) => { hypothesis.formula = 'e1'; });
  chapter.formulas = [
    { id: 'e1', text: 'E = h f', source: 'Planck, Verh. DPG 2 (1900)', grade: 'documented' },
  ];
  return chapter;
};

describe('chapter formulas', () => {
  const formulaMutate = (change) => {
    const chapter = withFormulas();
    change(chapter);
    return validateChapter(chapter, dicts);
  };

  test('a chapter with formulas referenced by its hypotheses has no problems', () => {
    assert.deepEqual(validateChapter(withFormulas(), dicts), []);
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
