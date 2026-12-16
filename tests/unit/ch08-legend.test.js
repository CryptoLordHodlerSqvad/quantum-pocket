import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dictionary = (lang) =>
  JSON.parse(readFileSync(new URL(`../../i18n/ch08.${lang}.json`, import.meta.url), 'utf8'));
const css = readFileSync(new URL('../../css/orbitals.css', import.meta.url), 'utf8');

test('ch08.curveShape has the {name} placeholder in every language', () => {
  for (const lang of ['en', 'it']) {
    assert.match(dictionary(lang)['ch08.curveShape'], /\{name\}/, lang);
  }
});

test('ch08.pointsLegend exists in every language', () => {
  for (const lang of ['en', 'it']) {
    assert.equal(typeof dictionary(lang)['ch08.pointsLegend'], 'string', lang);
  }
});

test('orbitals.css draws the legend-points dot as a circle', () => {
  assert.match(css, /\.legend-points::before\s*\{[^}]*border-radius:\s*50%/);
});
