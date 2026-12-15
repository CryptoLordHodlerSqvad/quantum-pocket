import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateChapter } from '../../src/chapters/schema.js';
import { loadProgress, isFinished, PROGRESS_KEY } from '../../src/state/progress.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));
const CHAPTERS = Array.from({ length: 11 }, (_, index) => `ch${String(index + 1).padStart(2, '0')}`);

const chapter = (id = 'ch01') => readJson(`data/chapters/${id}.json`);
const dictionaries = (id = 'ch01') => ({
  it: readJson(`i18n/${id}.it.json`),
  en: readJson(`i18n/${id}.en.json`),
});

function mutate(change) {
  const data = chapter();
  change(data);
  return validateChapter(data, dictionaries());
}

describe('formula card: real chapters', () => {
  for (const id of CHAPTERS) {
    test(`${id} has a card and its schema gives no problem`, () => {
      const data = chapter(id);
      assert.equal(typeof data.card, 'object');
      assert.deepEqual(validateChapter(data, dictionaries(id)), []);
    });
  }
});

describe('formula card: mutations', () => {
  test('a card that is not an object is reported', () => {
    const problems = mutate((c) => { c.card = 'x'; });
    assert.deepEqual(problems, ['card: invalid "x"']);
  });

  test('a formula outside the chapter formulas is reported', () => {
    const problems = mutate((c) => { c.card.formula = 'nope'; });
    assert.ok(problems.some((problem) => problem.startsWith('card.formula: unknown formula')));
  });

  test('an empty symbol list is reported', () => {
    const problems = mutate((c) => { c.card.symbols = []; });
    assert.deepEqual(problems, ['card.symbols: needs at least 1']);
  });

  test('a symbol without id is reported on its path', () => {
    const problems = mutate((c) => { delete c.card.symbols[1].id; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].startsWith('card.symbols[1].id'));
  });

  test('two symbols with the same id are reported', () => {
    const problems = mutate((c) => { c.card.symbols[1].id = 'energy'; });
    assert.ok(problems.some((problem) => problem.startsWith('card.symbols: duplicate id')));
  });

  test('a year given as a string is reported on its path', () => {
    const problems = mutate((c) => { c.card.source.year = '1900'; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].startsWith('card.source.year'));
  });

  test('an empty journal is reported on its path', () => {
    const problems = mutate((c) => { c.card.experiment.journal = ''; });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].startsWith('card.experiment.journal'));
  });

  test('a symbol key missing in one language is reported', () => {
    const data = chapter();
    const dicts = dictionaries();
    delete dicts.it['ch01.card.symbol.wavelength'];
    const problems = validateChapter(data, dicts);
    assert.deepEqual(problems, ['card: ch01.card.symbol.wavelength missing in it']);
  });
});

describe('formula card: old saves', () => {
  const OLD_SAVE = (stage) =>
    `{"version":1,"chapter":"ch01","snapshot":{"stage":"${stage}","hypothesis":"planck","tried":["wien"],"temperature":null,"challenges":[]},"notebook":{"found":[],"seen":[]}}`;
  const storageWith = (raw) => {
    const map = new Map([[PROGRESS_KEY, raw]]);
    return { getItem: (k) => map.get(k) ?? null };
  };

  test('a finished save without card field loads as finished', () => {
    const progress = loadProgress(storageWith(OLD_SAVE('history')));
    assert.equal(progress.version, 1);
    assert.equal(isFinished(progress.snapshot), true);
  });

  test('an unfinished save without card field loads as not finished', () => {
    const progress = loadProgress(storageWith(OLD_SAVE('bench')));
    assert.equal(progress.version, 1);
    assert.equal(isFinished(progress.snapshot), false);
  });
});

describe('formula card: notebook texts', () => {
  const KEYS = ['notebook.card.title', 'notebook.card.symbols', 'notebook.card.tested', 'notebook.card.source'];
  const SOURCE_PLACEHOLDERS = ['authors', 'journal', 'volume', 'pages', 'year'];

  for (const lang of ['en', 'it']) {
    test(`ui.${lang} has every notebook.card key`, () => {
      const ui = readJson(`i18n/ui.${lang}.json`);
      for (const key of KEYS) assert.equal(typeof ui[key], 'string', `${key} in ${lang}`);
    });
  }

  for (const lang of ['en', 'it']) {
    test(`notebook.card.source in ${lang} has exactly the reference placeholders`, () => {
      const text = readJson(`i18n/ui.${lang}.json`)['notebook.card.source'];
      const found = [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
      assert.deepEqual(found, [...SOURCE_PLACEHOLDERS].sort());
    });
  }
});
