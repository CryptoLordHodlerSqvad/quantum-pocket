import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkI18n } from '../../scripts/guards/i18n.mjs';
import { checkTerms } from '../../scripts/guards/terms.mjs';
import { runGuards } from '../../scripts/guards/run.mjs';

const families = (obj) => new Map(Object.entries(obj));
const words = (count) => 'word '.repeat(count).trim();
const CAPS = JSON.parse(
  readFileSync(new URL('../../data/word-caps.json', import.meta.url), 'utf8'),
);

test('a clean glossary with one marked term per language has no violations', () => {
  const map = families({
    terms: {
      it: { 'term.a.word': 'termopila', 'term.a.text': 'Uno strumento.' },
      en: { 'term.a.word': 'thermopile', 'term.a.text': 'A tool.' },
    },
    ui: {
      it: { hint: { explorer: 'Usa *termopila*', enthusiast: 'x', researcher: 'y' } },
      en: { hint: { explorer: 'Use *thermopile*', enthusiast: 'x', researcher: 'y' } },
    },
  });
  assert.deepEqual(checkTerms(map), []);
});

test('a mark in an action key is not allowed', () => {
  const map = families({
    terms: { it: { 'term.a.word': 'x', 'term.a.text': 'y' } },
    ui: { it: { 'action.go': 'Vai *x*', 'hint.h': 'Ciao *x*' } },
  });
  assert.deepEqual(checkTerms(map), ['i18n/ui.it.json: action.go: mark not allowed here']);
});

test('a mark in a term text is not allowed', () => {
  const map = families({
    terms: {
      it: { 'term.a.word': 'x', 'term.a.text': 'y *x*', 'term.b.word': 'z', 'term.b.text': 'w' },
    },
    ui: { it: { 'hint.h': 'Ciao *x* *z*' } },
  });
  assert.deepEqual(checkTerms(map), ['i18n/terms.it.json: term.a.text: mark not allowed here']);
});

test('a mark without a definition is reported', () => {
  const map = families({
    terms: { it: { 'term.a.word': 'x', 'term.a.text': 'y' } },
    ui: { it: { 'hint.h': 'Ciao *z* *x*' } },
  });
  assert.deepEqual(checkTerms(map), ['i18n/ui.it.json: hint.h: no definition for "z"']);
});

test('an unresolved mark in a depth text is reported with the depth', () => {
  const map = families({
    terms: { it: { 'term.a.word': 'x', 'term.a.text': 'y' } },
    ui: {
      it: {
        'hint.h': '*x*',
        b: { explorer: 'Ciao *z*', enthusiast: 'x', researcher: 'y' },
      },
    },
  });
  assert.deepEqual(checkTerms(map), ['i18n/ui.it.json: b:explorer: no definition for "z"']);
});

test('a word without a text is reported', () => {
  const map = families({
    terms: { it: { 'term.a.word': 'x' } },
    ui: { it: { 'hint.h': '*x*' } },
  });
  assert.deepEqual(checkTerms(map), ['i18n/terms.it.json: term.a: word and text go together']);
});

test('a text without a word is reported', () => {
  const map = families({
    terms: { it: { 'term.a.text': 'y' } },
    ui: { it: { 'hint.h': 'Ciao' } },
  });
  assert.deepEqual(checkTerms(map), ['i18n/terms.it.json: term.a: word and text go together']);
});

test('a definition that no text marks is reported', () => {
  const map = families({
    terms: { it: { 'term.a.word': 'x', 'term.a.text': 'y' } },
    ui: { it: { 'hint.h': 'Ciao' } },
  });
  assert.deepEqual(checkTerms(map), ['i18n/terms.it.json: term.a: definition never marked']);
});

test('two words equal after lowercasing are reported', () => {
  const map = families({
    terms: {
      it: {
        'term.a.word': 'X',
        'term.a.text': 'y',
        'term.b.word': 'x',
        'term.b.text': 'z',
      },
    },
    ui: { it: { 'hint.h': '*x*' } },
  });
  const violations = checkTerms(map);
  const text = violations.join('\n');
  assert.ok(text.includes('i18n/terms.it.json: term.b: same word as term.a'), text);
});

test('a form shared by two words is reported for the later term', () => {
  const map = families({
    terms: {
      it: {
        'term.a.word': 'x|y',
        'term.a.text': 'p',
        'term.b.word': 'Y',
        'term.b.text': 'q',
      },
    },
    ui: { it: { 'hint.h': '*x*' } },
  });
  assert.ok(checkTerms(map).includes('i18n/terms.it.json: term.b: same word as term.a'));
});

test('a marked alternative form of a term is not reported', () => {
  const map = families({
    terms: { it: { 'term.a.word': 'x|y', 'term.a.text': 'p' } },
    ui: { it: { 'hint.h': 'Ciao *y*' } },
  });
  assert.deepEqual(checkTerms(map), []);
});

test('a depth text marked only at explorer passes', () => {
  const map = families({
    terms: { it: { 'term.a.word': 'x', 'term.a.text': 'y' } },
    ui: { it: { hint: { explorer: '*x*', enthusiast: 'x', researcher: 'y' } } },
  });
  assert.deepEqual(checkTerms(map), []);
});

test('a term text of 30 words passes the i18n guard', () => {
  const dictionaries = {
    it: { 'term.a.text': words(30) },
    en: { 'term.a.text': words(30) },
  };
  assert.deepEqual(checkI18n('terms', dictionaries, { caps: CAPS, forbidden: [] }), []);
});

test('a term text of 41 words fails the i18n guard', () => {
  const dictionaries = {
    it: { 'term.a.text': words(41) },
    en: { 'term.a.text': words(30) },
  };
  const violations = checkI18n('terms', dictionaries, { caps: CAPS, forbidden: [] });
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.ok(violations[0].includes('term.a.text'));
  assert.ok(violations[0].includes('41 words > 40'));
});

test('the repository has no term violations', () => {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const termViolations = runGuards(root).filter((violation) =>
    /terms\.|no definition for|mark not allowed/.test(violation),
  );
  assert.deepEqual(termViolations, []);
});
