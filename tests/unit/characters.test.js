import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkCharacters, answerOf } from '../../src/chapters/characters.js';
import { validateChapter } from '../../src/chapters/schema.js';
import { loadAnswer, saveAnswer, CHARACTERS_KEY } from '../../src/state/characters.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));
const ch03 = read('data/chapters/ch03.json');
const dictionaries = { it: read('i18n/ch03.it.json'), en: read('i18n/ch03.en.json') };

const fakeStorage = () => ({
  items: {},
  getItem(k) {
    return this.items[k] ?? null;
  },
  setItem(k, v) {
    this.items[k] = v;
  },
});

const withCharacters = (patch) => {
  const characters = structuredClone(ch03.characters);
  patch(characters);
  return characters;
};

const check = (characters) => checkCharacters(characters, 'ch03', dictionaries);

test('the ch03 characters node is valid', () => {
  assert.deepEqual(check(ch03.characters), []);
  assert.deepEqual(validateChapter(ch03, dictionaries), []);
});

test('answers must hold exactly two items', () => {
  const errors = check(withCharacters((c) => c.answers.pop()));
  assert.ok(errors.length > 0);
});

test('an answer key outside the chapter is rejected', () => {
  const errors = check(withCharacters((c) => { c.answers[0].key = 'ch04.x'; }));
  assert.ok(errors.length > 0);
});

test('a key missing in one language is rejected', () => {
  const errors = checkCharacters(ch03.characters, 'ch03', {
    it: {},
    en: dictionaries.en,
  });
  assert.ok(errors.some((error) => error.includes('missing in it')));
});

test('a line with the quoted register is rejected', () => {
  const errors = check(withCharacters((c) => { c.line.register = 'quoted'; }));
  assert.ok(errors.length > 0);
});

test('a quote with the reconstructed register is rejected', () => {
  const errors = check(withCharacters((c) => { c.quote.register = 'reconstructed'; }));
  assert.ok(errors.length > 0);
});

test('a sketch path with markup is rejected', () => {
  const errors = check(withCharacters((c) => { c.sketch.paths[0] = 'M0 0<script>'; }));
  assert.ok(errors.length > 0);
});

test('a screen other than hypotheses is rejected', () => {
  const errors = check(withCharacters((c) => { c.screen = 'bench'; }));
  assert.ok(errors.length > 0);
});

test('answerOf finds the answer by id', () => {
  assert.deepEqual(answerOf(ch03, 'longer').reply.params, { low: 5, high: 90 });
  assert.equal(answerOf(ch03, 'nope'), null);
  assert.equal(answerOf({ id: 'ch01' }, 'longer'), null);
});

test('loadAnswer is null without storage or characters', () => {
  assert.equal(loadAnswer(null, ch03), null);
  assert.equal(loadAnswer(fakeStorage(), ch03), null);
});

test('a saved answer survives a load and is removed on null', () => {
  const storage = fakeStorage();
  saveAnswer(storage, ch03, 'source');
  assert.equal(loadAnswer(storage, ch03), 'source');
  assert.equal(storage.items[CHARACTERS_KEY], '{"ch03":"source"}');
  saveAnswer(storage, ch03, null);
  assert.equal(loadAnswer(storage, ch03), null);
});

test('invalid stored values load as null', () => {
  for (const raw of ['{"ch03":"nope"}', '[1]', 'not json']) {
    const storage = fakeStorage();
    storage.items[CHARACTERS_KEY] = raw;
    assert.equal(loadAnswer(storage, ch03), null, raw);
  }
});

test('a failing setItem does not throw', () => {
  const storage = { getItem: () => null, setItem() { throw new Error('quota'); } };
  assert.doesNotThrow(() => saveAnswer(storage, ch03, 'longer'));
});

test('saving keeps the answers of other chapters', () => {
  const storage = fakeStorage();
  storage.items[CHARACTERS_KEY] = '{"ch02":"x"}';
  saveAnswer(storage, ch03, 'longer');
  assert.deepEqual(JSON.parse(storage.items[CHARACTERS_KEY]), { ch02: 'x', ch03: 'longer' });
});
