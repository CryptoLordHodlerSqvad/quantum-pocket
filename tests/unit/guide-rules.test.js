import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentEntry, isLast, isPast, laterControls } from '../../src/game/guide.js';

const guide = JSON.parse(readFileSync(new URL('../../data/guide.json', import.meta.url), 'utf8'));
const load = (file) => JSON.parse(readFileSync(new URL(`../../i18n/${file}`, import.meta.url), 'utf8'));
const dictionaries = {
  it: { ...load('ui.it.json'), ...load('ch01.it.json') },
  en: { ...load('ui.en.json'), ...load('ch01.en.json') },
};

const all = () => true;
const none = new Set();
const home = { screen: 'home', chapter: 'ch01' };
const read = { screen: 'chapter', chapter: 'ch01', stage: 'read', steps: undefined };
const ask = { screen: 'chapter', chapter: 'ch01', stage: 'hypotheses', steps: { id: 'paschen', phase: 'ask' } };
const result = { screen: 'chapter', chapter: 'ch01', stage: 'hypotheses', steps: { id: 'paschen', phase: 'result' } };
const entry = (id) => guide.entries.find((item) => item.id === id);

test('the home place starts with the start entry', () => {
  assert.equal(currentEntry(guide, home, none, all), entry('start'));
});

test('the read stage walks depth, then header, past a missing control', () => {
  assert.equal(currentEntry(guide, read, none, all), entry('depth'));
  assert.equal(currentEntry(guide, read, new Set(['depth']), all), entry('header'));
  const absent = (control) => control !== '.depth-card';
  assert.equal(currentEntry(guide, read, none, absent), entry('header'));
});

test('controls of later entries on the same place stay hidden', () => {
  assert.deepEqual(laterControls(guide, read, entry('depth')), ['#notebook-open', '#chapter-action']);
});

test('the paschen ask place skips a missing term and reaches told', () => {
  const done = new Set(['task']);
  const absent = (control) => control !== '#step-task button.term';
  assert.equal(currentEntry(guide, ask, done, absent), entry('told'));
});

test('the paschen result place goes from result to next', () => {
  assert.equal(currentEntry(guide, result, none, all), entry('result'));
  assert.equal(currentEntry(guide, result, new Set(['result']), all), entry('next'));
});

test('only the last entry is the last one', () => {
  assert.equal(isLast(guide, entry('next')), true);
  assert.equal(isLast(guide, entry('result')), false);
});

test('a place past the guided step is recognised', () => {
  assert.equal(isPast(guide, ask), false);
  const past = { screen: 'chapter', chapter: 'ch01', stage: 'hypotheses', steps: { id: 'lummerPringsheim' } };
  assert.equal(isPast(guide, past), true);
  assert.equal(isPast(guide, { ...past, chapter: 'ch02' }), false);
});

test('a chapter other than the guided one has no entry', () => {
  assert.equal(currentEntry(guide, { ...ask, chapter: 'ch02' }, none, all), null);
});

test('every entry has a label in both languages and its params exist', () => {
  for (const item of guide.entries) {
    for (const lang of Object.keys(dictionaries)) assert.ok(`guide.${item.id}` in dictionaries[lang], `guide.${item.id} in ${lang}`);
    for (const key of Object.values(item.params ?? {})) {
      for (const lang of Object.keys(dictionaries)) assert.ok(key in dictionaries[lang], `${key} in ${lang}`);
    }
  }
});

test('every control is an id, class or attribute selector without positional pseudo-classes', () => {
  for (const item of guide.entries) {
    assert.match(item.control, /^[#.[]/);
    assert.doesNotMatch(item.control, /:(nth-|first|last|eq)/);
  }
});
