import { test } from 'node:test';
import assert from 'node:assert/strict';
import { termIndex, termKey, termPieces } from '../../src/i18n/terms.js';

test('termIndex lowercases words with the language', () => {
  const index = termIndex({ 'term.thermopile.word': 'Termopila' }, 'it');
  assert.equal(index.get('termopila'), 'thermopile');
});

test('termIndex ignores keys that are not term word keys', () => {
  const dictionary = {
    'term.a.text': 'x',
    'term.b.word': 'Y',
    'other.word': 'z',
    'term.c.word': 5,
  };
  assert.deepEqual([...termIndex(dictionary, 'en')], [['y', 'b']]);
});

test('termIndex maps every form of a word to its id', () => {
  const index = termIndex({ 'term.f.word': 'Frequency|frequencies' }, 'en');
  assert.equal(index.get('frequency'), 'f');
  assert.equal(index.get('frequencies'), 'f');
});

test('termPieces resolves a plural form to its id', () => {
  const index = termIndex({ 'term.f.word': 'Frequency|frequencies' }, 'en');
  assert.deepEqual(termPieces('two *frequencies*', index, 'en'), [
    { text: 'two ', id: null },
    { text: 'frequencies', id: 'f' },
  ]);
});

test('termPieces resolves marks found in the index only', () => {
  const index = new Map([['termopila', 'thermopile']]);
  assert.deepEqual(termPieces('a *Termopila* b *x*', index, 'it'), [
    { text: 'a ', id: null },
    { text: 'Termopila', id: 'thermopile' },
    { text: ' b ', id: null },
    { text: 'x', id: null },
  ]);
});

test('termKey builds the text key of an id', () => {
  assert.equal(termKey('k'), 'term.k.text');
});
