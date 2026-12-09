import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkI18n } from '../../scripts/guards/i18n.mjs';
import { createTranslator } from '../../src/i18n/t.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));

const dictionaries = {
  it: readJson('i18n/ui.it.json'),
  en: readJson('i18n/ui.en.json'),
};
const caps = readJson('data/word-caps.json');
const forbidden = readJson('data/forbidden-phrases.json').concepts;

describe('ui i18n dictionaries', () => {
  test('the real ui files pass checkI18n with the real caps and phrases', () => {
    assert.deepEqual(checkI18n('ui', dictionaries, { caps, forbidden }), []);
  });

  test('both languages have the same keys', () => {
    assert.deepEqual(Object.keys(dictionaries.it).sort(), Object.keys(dictionaries.en).sort());
  });

  test('createTranslator returns the real action.next in each language', () => {
    const it = createTranslator({ dictionaries, lang: 'it' });
    const en = createTranslator({ dictionaries, lang: 'en' });
    assert.equal(it('action.next'), 'Avanti');
    assert.equal(en('action.next'), 'Next');
  });
});
