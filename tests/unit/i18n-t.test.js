import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEPTHS, createTranslator } from '../../src/i18n/t.js';

const dictionaries = {
  it: {
    'plain': 'Testo',
    'layered': { explorer: 'Esploratore', enthusiast: 'Appassionato', researcher: 'Ricercatore' },
    'lines': 'Righe',
    'onlyEnDepth': { explorer: 'Solo esploratore' },
  },
  en: {
    'plain': 'Text',
    'layered': { explorer: 'Explorer', enthusiast: 'Enthusiast', researcher: 'Researcher' },
    'lines': '{count} lines',
    'onlyEn': 'English only',
    'onlyEnDepth': { explorer: 'Explorer only', enthusiast: 'Enthusiast only' },
  },
};

function setup(lang) {
  const missing = [];
  const t = createTranslator({ dictionaries, lang, onMissing: (message) => missing.push(message) });
  return { t, missing };
}

test('string value is used as is at every depth', () => {
  const { t, missing } = setup('it');
  assert.equal(t('plain'), 'Testo');
  assert.equal(t('plain', { depth: 'researcher' }), 'Testo');
  assert.deepEqual(missing, []);
});

test('object value uses the requested depth, explorer by default', () => {
  const { t, missing } = setup('it');
  assert.equal(t('layered', { depth: 'researcher' }), 'Ricercatore');
  assert.equal(t('layered'), 'Esploratore');
  assert.deepEqual(missing, []);
});

test('key missing in the language falls back to English and reports it', () => {
  const { t, missing } = setup('it');
  assert.equal(t('onlyEn'), 'English only');
  assert.equal(missing.length, 1);
  assert.ok(missing[0].includes('it:onlyEn'));
});

test('depth missing in the language falls back to English depth and reports it', () => {
  const { t, missing } = setup('it');
  assert.equal(t('onlyEnDepth', { depth: 'enthusiast' }), 'Solo esploratore');
  assert.equal(missing.length, 1);
  assert.ok(missing[0].includes('enthusiast'));
});

test('key missing everywhere returns the key and reports both gaps', () => {
  const { t, missing } = setup('it');
  assert.equal(t('nowhere'), 'nowhere');
  assert.equal(missing.length, 2);
});

test('placeholder is filled from params', () => {
  const { t, missing } = setup('en');
  assert.equal(t('lines', { params: { count: 4 } }), '4 lines');
  assert.deepEqual(missing, []);
});

test('plural pair is chosen by count with Intl.PluralRules', () => {
  const plural = {
    it: { 'lines.one': '{count} riga', 'lines.other': '{count} righe' },
    en: { 'lines.one': '{count} line', 'lines.other': '{count} lines' },
  };
  const translate = (lang) =>
    createTranslator({ dictionaries: plural, lang, onMissing: () => {} });
  assert.equal(translate('it')('lines', { params: { count: 1 } }), '1 riga');
  assert.equal(translate('it')('lines', { params: { count: 4 } }), '4 righe');
  assert.equal(translate('en')('lines', { params: { count: 1 } }), '1 line');
});

test('placeholder without param stays and reports the gap', () => {
  const { t, missing } = setup('en');
  assert.equal(t('lines'), '{count} lines');
  assert.equal(missing.length, 1);
});

test('DEPTHS lists the three depths in order', () => {
  assert.deepEqual(DEPTHS, ['explorer', 'enthusiast', 'researcher']);
});

test('without onMissing a gap goes to console.error once', (t) => {
  const error = t.mock.method(console, 'error', () => {});
  const translate = createTranslator({ dictionaries, lang: 'it' });
  assert.equal(translate('nowhere'), 'nowhere');
  assert.equal(error.mock.callCount(), 2);
  assert.ok(error.mock.calls[0].arguments[0].includes('nowhere'));
});

test('lookup reports the language of the text it returns', () => {
  const { t } = setup('it');
  assert.deepEqual(t.lookup('onlyEn'), { text: 'English only', lang: 'en' });
  assert.deepEqual(t.lookup('layered', { depth: 'enthusiast' }), {
    text: 'Appassionato',
    lang: 'it',
  });
});

test('missing depth falls back to a lower depth in the same language first', () => {
  const partial = {
    it: { 'key': { explorer: 'IT esploratore', enthusiast: 'IT appassionato' } },
    en: { 'key': { explorer: 'EN explorer', enthusiast: 'EN enthusiast', researcher: 'EN researcher' } },
  };
  const missing = [];
  const translate = createTranslator({
    dictionaries: partial,
    lang: 'it',
    onMissing: (message) => missing.push(message),
  });
  assert.deepEqual(translate.lookup('key', { depth: 'researcher' }), {
    text: 'IT appassionato',
    lang: 'it',
  });
  assert.equal(missing.length, 1);
});

test('every depth missing in the language uses the English text', () => {
  const onlyEn = {
    it: {},
    en: { 'key': { explorer: 'EN explorer', enthusiast: 'EN enthusiast', researcher: 'EN researcher' } },
  };
  const translate = createTranslator({ dictionaries: onlyEn, lang: 'it', onMissing: () => {} });
  assert.deepEqual(translate.lookup('key', { depth: 'researcher' }), {
    text: 'EN researcher',
    lang: 'en',
  });
});

test('a number param is formatted in the language of the text', () => {
  const numeric = {
    it: { 'dist': '{n} nm' },
    en: { 'dist': '{n} nm', 'onlyEn': '{n} nm' },
  };
  const translate = (lang) => createTranslator({ dictionaries: numeric, lang, onMissing: () => {} });
  assert.equal(translate('it')('dist', { params: { n: 1234.5 } }), '1234,5 nm');
  assert.equal(translate('en')('dist', { params: { n: 1234.5 } }), '1,234.5 nm');
  assert.equal(translate('it')('onlyEn', { params: { n: 1234.5 } }), '1,234.5 nm');
});

test('a null value falls back like a missing one', () => {
  const { t, missing } = setup('it');
  const withNull = { it: { ...dictionaries.it, onlyEn: null }, en: dictionaries.en };
  const translate = createTranslator({
    dictionaries: withNull,
    lang: 'it',
    onMissing: (message) => missing.push(message),
  });
  assert.equal(translate('onlyEn'), 'English only');
  assert.equal(missing.length, 1);
  assert.ok(missing[0].includes('it:onlyEn'));
  assert.equal(t('plain'), 'Testo');
});
