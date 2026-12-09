import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatList, formatNumber, pluralKey, splitMarks } from '../../src/i18n/format.js';
import { pickLanguage, applyLang } from '../../src/i18n/lang.js';

test('formatNumber follows the language decimal and grouping separators', () => {
  assert.equal(formatNumber('it', 12345.5), '12.345,5');
  assert.equal(formatNumber('en', 12345.5), '12,345.5');
  assert.equal(formatNumber('it', 0.5, { maximumFractionDigits: 1 }), '0,5');
});

test('formatList joins with the language conjunction', () => {
  assert.equal(formatList('it', ['656', '486', '434', '410']), '656, 486, 434 e 410');
  assert.equal(formatList('en', ['a', 'b', 'c']), 'a, b, and c');
});

test('pluralKey picks the one form only for singular counts', () => {
  assert.equal(pluralKey('it', 'lines', 1), 'lines.one');
  assert.equal(pluralKey('it', 'lines', 4), 'lines.other');
  assert.equal(pluralKey('en', 'lines', 0), 'lines.other');
});

test('splitMarks splits on *term* pairs in order', () => {
  assert.deepEqual(splitMarks('a *b* c'), [
    { text: 'a ', mark: false },
    { text: 'b', mark: true },
    { text: ' c', mark: false },
  ]);
});

test('splitMarks drops empty segments at the edges', () => {
  assert.deepEqual(splitMarks('*n* values'), [
    { text: 'n', mark: true },
    { text: ' values', mark: false },
  ]);
});

test('splitMarks keeps text without pairs as one plain segment', () => {
  assert.deepEqual(splitMarks('no marks'), [{ text: 'no marks', mark: false }]);
  assert.deepEqual(splitMarks('a * b'), [{ text: 'a * b', mark: false }]);
});

test('pickLanguage returns the first supported primary subtag', () => {
  assert.equal(pickLanguage(['it-IT', 'en']), 'it');
  assert.equal(pickLanguage(['EN-us']), 'en');
});

test('pickLanguage falls back when nothing is supported', () => {
  assert.equal(pickLanguage(['fr-FR', 'de']), 'en');
  assert.equal(pickLanguage([]), 'en');
});

test('applyLang sets the document language', () => {
  const doc = { documentElement: {} };
  applyLang(doc, 'it');
  assert.equal(doc.documentElement.lang, 'it');
});
