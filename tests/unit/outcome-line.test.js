import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createTranslator } from '../../src/i18n/t.js';
import { outcomeText } from '../../src/ui/outcome-line.js';

const load = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const readJson = (path) => JSON.parse(load(path));
const ch01 = readJson('../../data/chapters/ch01.json');

const dictionaries = {
  en: {
    ...readJson('../../i18n/ui.en.json'),
    ...readJson('../../i18n/ch01.en.json'),
    ...readJson('../../i18n/ch11.en.json'),
  },
  it: {
    ...readJson('../../i18n/ui.it.json'),
    ...readJson('../../i18n/ch01.it.json'),
    ...readJson('../../i18n/ch11.it.json'),
  },
};

const translator = (lang) =>
  createTranslator({
    dictionaries: { [lang]: dictionaries[lang] },
    lang,
    fallback: lang,
    onMissing: () => {},
  });

const ch11 = { id: 'ch11', prediction: { axis: { decimals: 2 }, choices: [] } };

test('a number outcome outside the error bar reads the ch01 sentence and the outside line in English', () => {
  const outcome = {
    kind: 'number',
    predicted: 1.1,
    measured: 1.45,
    error: 0.02,
    within: false,
    params: { temperature: 1400 },
  };
  assert.equal(
    outcomeText(translator('en'), ch01, outcome, 'en'),
    'At 1,400 °C you predicted 1.10 times; measured 1.45 ± 0.02. Your prediction is outside the error bar.',
  );
});

test('a number outcome inside the error bar ends with the within sentence', () => {
  const outcome = {
    kind: 'number',
    predicted: 1.1,
    measured: 1.11,
    error: 0.02,
    within: true,
    params: { temperature: 1400 },
  };
  const text = outcomeText(translator('en'), ch01, outcome, 'en');
  assert.ok(text.endsWith('Your prediction is inside the error bar.'));
});

test('a number outcome in Italian keeps the ch01 wording and decimal comma', () => {
  const outcome = {
    kind: 'number',
    predicted: 1.1,
    measured: 1.45,
    error: 0.02,
    within: false,
    params: { temperature: 1400 },
  };
  const text = outcomeText(translator('it'), ch01, outcome, 'it');
  assert.ok(text.startsWith('A 1400 °C avevi previsto 1,10 volte; misurato 1,45 ± 0,02.'));
});

test('a ch11 number outcome uses ch11.outcome with two decimals', () => {
  const outcome = {
    kind: 'number',
    predicted: 0.5,
    measured: 0.48,
    error: 0.03,
    within: true,
    params: {},
  };
  assert.equal(
    outcomeText(translator('en'), ch11, outcome, 'en'),
    'You predicted V = 0.50; measured V = 0.48 ± 0.03. Your prediction is inside the error bar.',
  );
});

test('a choice outcome that agrees names the chosen label', () => {
  const t = translator('en');
  const outcome = { kind: 'choice', hypothesis: 'planck', agrees: true };
  assert.equal(
    outcomeText(t, ch01, outcome, 'en'),
    `You expected: ${t('ch01.choice.line')}. That is what happened.`,
  );
});

test('a choice outcome that differs names the chosen label', () => {
  const t = translator('en');
  const outcome = { kind: 'choice', hypothesis: 'planck', agrees: false };
  assert.equal(
    outcomeText(t, ch01, outcome, 'en'),
    `You expected: ${t('ch01.choice.line')}. It went differently.`,
  );
});

test('an unknown outcome gives the did-not-know sentence', () => {
  const outcome = { kind: 'unknown' };
  assert.equal(
    outcomeText(translator('en'), ch01, outcome, 'en'),
    'You said you did not know. Now you have seen it.',
  );
});

test('the outcome is wired into the run and view files', () => {
  for (const path of [
    '../../src/ui/chapter-run.js',
    '../../src/ui/ch10-run.js',
    '../../src/ui/ch11-run.js',
  ]) {
    assert.ok(load(path).includes('outcomeOf('), path);
  }
  for (const path of [
    '../../src/ui/chapter-result.js',
    '../../src/ui/ch10-nature.js',
    '../../src/ui/ch11-nature.js',
  ]) {
    assert.ok(load(path).includes('outcome'), path);
  }
  const views = load('../../src/ui/chapter-views.js');
  assert.ok(views.includes('chapter-predict-note'));
  assert.ok(views.includes('chapter.predictNote'));
});
