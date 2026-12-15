import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createTranslator } from '../../src/i18n/t.js';
import { verdictView } from '../../src/ui/chapter-result.js';

const load = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const readJson = (path) => JSON.parse(load(path));
const ch01 = readJson('../../data/chapters/ch01.json');
const wien = ch01.hypotheses.find((hypothesis) => hypothesis.id === 'wien');

function fakeDoc() {
  return {
    documentElement: { lang: 'en' },
    createElement: () => ({ id: '', className: '', textContent: '', append() {} }),
  };
}

const verdict = {
  holds: false,
  temperature: 1474,
  measured: 1.49,
  predicted: 1.12,
  sigmas: 18.6,
  outcome: null,
};

const chart = { element: { fake: true } };

test('the ch01 hint receives the gap in error bars rounded to whole numbers', () => {
  const calls = [];
  const t = (key, options) => {
    calls.push({ key, options });
    return key;
  };
  verdictView({
    doc: fakeDoc(),
    t,
    chapter: ch01,
    chart,
    chosen: wien,
    ghost: null,
    verdict,
    depth: () => 'researcher',
  });
  const hint = calls.find((call) => call.key === 'ch01.hint.wien');
  assert.equal(hint.options.params.sigmas, '19');
});

test('the researcher hint text reads the gap in error bars in English', () => {
  const dictionary = {
    ...readJson('../../i18n/ui.en.json'),
    ...readJson('../../i18n/ch01.en.json'),
  };
  const t = createTranslator({
    dictionaries: { en: dictionary },
    lang: 'en',
    fallback: 'en',
    onMissing: () => {},
  });
  const text = t('ch01.hint.wien', { depth: 'researcher', params: { sigmas: '19' } });
  assert.ok(text.includes('19 error bars'));
  assert.ok(!text.includes('{'));
});
