import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createTranslator } from '../../src/i18n/t.js';
import { outcomeOf } from '../../src/chapters/outcome.js';
import { ghostOf } from '../../src/ui/chapter-views.js';
import { outcomeText } from '../../src/ui/outcome-line.js';

const load = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const readJson = (path) => JSON.parse(load(path));
const ch01 = readJson('../../data/chapters/ch01.json');

const dictionaries = {
  en: {
    ...readJson('../../i18n/ui.en.json'),
    ...readJson('../../i18n/ch01.en.json'),
  },
  it: {
    ...readJson('../../i18n/ui.it.json'),
    ...readJson('../../i18n/ch01.it.json'),
  },
};

const translator = (lang) =>
  createTranslator({
    dictionaries: { [lang]: dictionaries[lang] },
    lang,
    fallback: lang,
    onMissing: () => {},
  });

const noHolds = () => false;
const wien = ch01.hypotheses.find((h) => h.id === 'wien');
const planck = ch01.hypotheses.find((h) => h.id === 'planck');
const numberAnswer = { value: 1.4249, error: 0.02, params: { temperature: 1400 } };

test('an earlier choice ghost gives an outcome flagged earlier', () => {
  const outcome = outcomeOf({
    chapter: ch01,
    ghost: { ...wien, earlier: true },
    answer: null,
    holdsFor: noHolds,
  });
  assert.deepEqual(outcome, { kind: 'choice', hypothesis: 'wien', agrees: false, earlier: true });
});

test('a choice ghost without earlier gives an outcome with no earlier key', () => {
  const outcome = outcomeOf({ chapter: ch01, ghost: wien, answer: null, holdsFor: noHolds });
  assert.deepEqual(outcome, { kind: 'choice', hypothesis: 'wien', agrees: false });
  assert.equal('earlier' in outcome, false);
});

test('an earlier number ghost gives an outcome flagged earlier', () => {
  const ghost = { mark: { value: 1.4 }, earlier: true };
  const outcome = outcomeOf({ chapter: ch01, ghost, answer: numberAnswer, holdsFor: noHolds });
  assert.equal(outcome.earlier, true);
  assert.equal(outcome.kind, 'number');
});

test('a number ghost without earlier gives an outcome with no earlier key', () => {
  const ghost = { mark: { value: 1.4 } };
  const outcome = outcomeOf({ chapter: ch01, ghost, answer: numberAnswer, holdsFor: noHolds });
  assert.equal('earlier' in outcome, false);
});

test('ghostOf with earlier flags a choice ghost and keeps the hypothesis', () => {
  assert.deepEqual(ghostOf(ch01, 'line', true), { ...planck, earlier: true });
});

test('ghostOf without earlier returns the plain hypothesis', () => {
  const ghost = ghostOf(ch01, 'line', false);
  assert.equal(ghost, planck);
  assert.equal('earlier' in ghost, false);
});

test('ghostOf with earlier flags a number ghost', () => {
  assert.deepEqual(ghostOf(ch01, 1.4, true), {
    mark: { temperature: ch01.prediction.axis.temperature, value: 1.4 },
    earlier: true,
  });
});

test('ghostOf without earlier returns the plain number mark', () => {
  assert.deepEqual(ghostOf(ch01, 1.4, false), {
    mark: { temperature: ch01.prediction.axis.temperature, value: 1.4 },
  });
});

test('ghostOf with earlier leaves an unknown choice undefined', () => {
  assert.equal(ghostOf(ch01, 'unknown', true), undefined);
});

test('an earlier choice that differs reads the earlierDiffers line', () => {
  const t = translator('en');
  const outcome = { kind: 'choice', hypothesis: 'wien', agrees: false, earlier: true };
  const text = outcomeText(t, ch01, outcome, 'en');
  assert.equal(text, `Your first-test prediction: ${t('ch01.choice.flat')}. The data do not follow it.`);
  assert.equal(text.includes(t('chapter.outcome.differs', { params: { choice: t('ch01.choice.flat') } })), false);
  assert.ok(text.includes(t('chapter.outcome.earlierDiffers', { params: { choice: t('ch01.choice.flat') } })));
});

test('an earlier choice that agrees reads the earlierAgrees line', () => {
  const t = translator('en');
  const outcome = { kind: 'choice', hypothesis: 'planck', agrees: true, earlier: true };
  assert.equal(
    outcomeText(t, ch01, outcome, 'en'),
    `Your first-test prediction: ${t('ch01.choice.line')}. That is what happened.`,
  );
});

test('an earlier choice in Italian reads the Italian earlierDiffers line', () => {
  const t = translator('it');
  const outcome = { kind: 'choice', hypothesis: 'wien', agrees: false, earlier: true };
  assert.equal(
    outcomeText(t, ch01, outcome, 'it'),
    `${t('chapter.outcome.earlierDiffers', { params: { choice: t('ch01.choice.flat') } })}`,
  );
});

test('an earlier number starts with the earlier sentence', () => {
  const t = translator('en');
  const outcome = {
    kind: 'number',
    predicted: 1.4,
    measured: 1.42,
    error: 0.02,
    within: true,
    params: { temperature: 1400 },
    earlier: true,
  };
  const text = outcomeText(t, ch01, outcome, 'en');
  assert.ok(text.startsWith(`${t('chapter.outcome.earlier')} `));
  assert.ok(text.endsWith(t('chapter.outcome.within')));
});

test('an earlier number without an error bar starts with the earlier sentence', () => {
  const t = translator('en');
  const outcome = {
    kind: 'number',
    predicted: 1.4,
    measured: 1.42,
    error: null,
    within: null,
    params: { temperature: 1400 },
    earlier: true,
  };
  const text = outcomeText(t, ch01, outcome, 'en');
  assert.ok(text.startsWith(`${t('chapter.outcome.earlier')} `));
  assert.equal(text.includes(t('chapter.outcome.within')), false);
});
