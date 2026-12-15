import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formulaShown, formulaPieces, formulaOf } from '../../src/chapters/formula-depth.js';
import { DEPTHS } from '../../src/i18n/t.js';
import { checkI18n } from '../../scripts/guards/i18n.mjs';

const root = new URL('../../', import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const CHAPTERS = Array.from({ length: 11 }, (_, i) => `ch${String(i + 1).padStart(2, '0')}`);
const chapterData = Object.fromEntries(CHAPTERS.map((ch) => [ch, readJson(`data/chapters/${ch}.json`)]));
const formulaTexts = CHAPTERS.flatMap((ch) => (chapterData[ch].formulas ?? []).map((f) => f.text));
const FORMULA_KEY = /^ch\d{2}\.formula\./;
const RELATION = /[^\s{}]\s*[=≤≥∝]\s*[^\s{]/;

function depthTexts(value) {
  if (typeof value === 'string') return [[null, value]];
  return DEPTHS.map((depth) => [depth, value[depth]]);
}

function proseIssues(file, dictionary) {
  return Object.entries(dictionary).flatMap(([key, value]) =>
    depthTexts(value).flatMap(([depth, text]) => {
      const where = `${file}: ${key}: ${depth ?? 'text'}`;
      const found = [];
      if (text.includes('{formula}')) found.push(`${where}: {formula} placeholder`);
      if (formulaTexts.some((formula) => text.includes(formula))) found.push(`${where}: formula text`);
      if (!FORMULA_KEY.test(key) && RELATION.test(text)) found.push(`${where}: relation between symbols`);
      return found;
    }),
  );
}

test('formulaShown follows the depth table', () => {
  const expected = {
    explorer: [false, false],
    enthusiast: [false, true],
    researcher: [true, true],
  };
  for (const depth of DEPTHS) {
    const [unrequested, requested] = expected[depth];
    assert.equal(formulaShown(depth, false), unrequested, depth);
    assert.equal(formulaShown(depth, true), requested, depth);
  }
  assert.equal(formulaShown(null, true), false);
  assert.equal(formulaShown('nope', true), false);
});

test('formulaPieces splits the superscript and subscript markers', () => {
  assert.deepEqual(formulaPieces('E = Cλ⁻⁵ / (e^(c/λT) − 1)'), [
    { text: 'E = Cλ⁻⁵ / (e', mark: null },
    { text: 'c/λT', mark: 'sup' },
    { text: ' − 1)', mark: null },
  ]);
  assert.deepEqual(formulaPieces('α = N_c·N₁'), [
    { text: 'α = N', mark: null },
    { text: 'c', mark: 'sub' },
    { text: '·N₁', mark: null },
  ]);
  assert.deepEqual(formulaPieces('V = 1'), [{ text: 'V = 1', mark: null }]);
  assert.deepEqual(formulaPieces('|ψ(q₁…q_f)|² dq₁…dq_f'), [
    { text: '|ψ(q₁…q', mark: null },
    { text: 'f', mark: 'sub' },
    { text: ')|² dq₁…dq', mark: null },
    { text: 'f', mark: 'sub' },
  ]);
});

test('formula pieces rebuild every formula without markers and no piece is empty', () => {
  for (const text of formulaTexts) {
    const pieces = formulaPieces(text);
    const expected = text.replace(/\^\(([^()]*)\)/gsu, '$1').replace(/_/gu, '');
    assert.equal(pieces.map((piece) => piece.text).join(''), expected, text);
    assert.ok(pieces.every((piece) => piece.text !== ''), text);
  }
});

test('no i18n prose contains a formula', () => {
  const issues = [];
  for (const lang of ['it', 'en']) {
    for (const ch of CHAPTERS) {
      const file = `i18n/${ch}.${lang}.json`;
      issues.push(...proseIssues(file, readJson(file)));
    }
    issues.push(...proseIssues(`i18n/ui.${lang}.json`, readJson(`i18n/ui.${lang}.json`)));
  }
  assert.deepEqual(issues, []);
});

test('the prose check reports a relation between symbols at explorer', () => {
  const issues = proseIssues('mutant', { 'ch99.x': { explorer: 'E = hν', enthusiast: 'a', researcher: 'b' } });
  assert.equal(issues.length, 1, issues.join('\n'));
  assert.ok(issues[0].includes('ch99.x'), issues[0]);
  assert.ok(issues[0].includes('explorer'), issues[0]);
});

test('formulaOf returns the entry with the id or null', () => {
  assert.ok(formulaOf(chapterData.ch01, 'planck').text.startsWith('E = Cλ⁻⁵'));
  assert.equal(formulaOf(chapterData.ch01, 'nope'), null);
  assert.equal(formulaOf({}, 'x'), null);
});

test('a flat formula key has the explorer cap, other flat keys keep the text cap', () => {
  const twenty = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon';
  const caps = readJson('data/word-caps.json');
  const dictionaries = {
    it: { 'ch01.formula.x': twenty, 'ch01.long': twenty },
    en: { 'ch01.formula.x': twenty, 'ch01.long': twenty },
  };
  const violations = checkI18n('ch01', dictionaries, { caps, forbidden: [] });
  assert.equal(violations.length, 2, violations.join('\n'));
  assert.ok(violations.every((v) => v.includes('ch01.long: 20 words > 12')), violations.join('\n'));
});
