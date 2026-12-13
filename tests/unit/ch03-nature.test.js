import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTranslator } from '../../src/i18n/t.js';
import { markY, gapText } from '../../src/ui/ch03-nature.js';
import { scatterMark } from '../../src/ui/ch03-predict.js';

const dictionary = JSON.parse(readFileSync('i18n/ch03.en.json', 'utf8'));
const ui = JSON.parse(readFileSync('i18n/ui.en.json', 'utf8'));
const t = createTranslator({
  dictionaries: { en: { ...ui, ...dictionary } },
  lang: 'en',
  onMissing: (message) => {
    throw new Error(message);
  },
});
const ch03 = JSON.parse(readFileSync('data/chapters/ch03.json', 'utf8'));

test('markY puts a zero prediction on the bottom line and 10 at 1', () => {
  assert.equal(markY(ch03, 0), -1);
  assert.equal(markY(ch03, 10), 1);
});

test('the thomson gap text uses the plural form of its count', () => {
  const verdict = { count: 4, total: 1000000, zeros: 5101, thomson: 5106, expected: 0 };
  const params = { count: 4, total: 1000000, zeros: 5101, thomson: 5106 };
  const text = gapText(t, { id: 'thomson' }, verdict);
  assert.equal(text, t('ch03.gap.thomson', { params }));
  assert.ok(text.includes('5,101'));
});

test('the thomson gap text uses the one form for a count of one', () => {
  const verdict = { count: 1, total: 1000000, zeros: 5101, thomson: 5106, expected: 0 };
  const params = { count: 1, total: 1000000, zeros: 5101, thomson: 5106 };
  assert.equal(gapText(t, { id: 'thomson' }, verdict), t('ch03.gap.thomson.one', { params }));
});

test('the rutherford gap text rounds the expected count to one decimal', () => {
  const verdict = { count: 25, total: 1000000, zeros: 5102, thomson: 5106, expected: 8.5345 };
  const text = gapText(t, { id: 'rutherford' }, verdict);
  assert.ok(text.includes('8.5'));
  assert.ok(!text.includes('8.53'));
});

test('the scatter mark shows the value with one decimal', () => {
  assert.equal(scatterMark(t, ch03, 8.5, 'en'), t('ch03.predictionMark', { params: { value: '8.5' } }));
});

test('the nature module has one live region and the expected imports', () => {
  const source = readFileSync('src/ui/ch03-nature.js', 'utf8');
  assert.equal(source.split('aria-live').length - 1, 1);
  assert.ok(source.includes('kindOf'));
  assert.ok(source.includes("'ch03.tracksNote'"));
  assert.ok(source.includes("'chapter-gap'"));
  assert.ok(!source.includes("'../chapters/ch01.js'"));
  assert.ok(!source.includes("'./ch02-nature.js'"));
});
