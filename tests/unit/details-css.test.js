import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [detailsCss, indexHtml] = await Promise.all([
  readFile(new URL('css/details.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
]);

test('index.html links details.css after predict.css and explore.css stays last', () => {
  const links = [...indexHtml.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  const i = links.indexOf('./css/predict.css');
  assert.equal(links[i + 1], './css/details.css');
  assert.equal(links.at(-1), './css/explore.css');
});

test('details.css defines the curve draw and wait selectors', () => {
  assert.ok(detailsCss.includes('.chart-curves.chart-wait {'));
  assert.ok(detailsCss.includes('.chart-curves.chart-draw {'));
  assert.ok(detailsCss.includes('@keyframes curve-draw'));
});

test('the chart-draw rule names curve-draw and 600ms', () => {
  const rule = detailsCss.match(/\.chart-curves\.chart-draw \{[^}]*\}/)?.[0] ?? '';
  assert.ok(rule.includes('curve-draw'));
  assert.ok(rule.includes('600ms'));
});

test('the year stamp uses the chapter id selector and the shared stamp-in keyframes', () => {
  assert.ok(detailsCss.includes('#chapter #chapter-year {'));
  assert.ok(detailsCss.includes('#chapter #chapter-year.stamping {'));
  const rule = detailsCss.match(/#chapter #chapter-year\.stamping \{[^}]*\}/)?.[0] ?? '';
  assert.ok(rule.includes('stamp-in'));
  assert.ok(rule.includes('350ms'));
  assert.ok(rule.includes('250ms'));
});

test('the counter reel and digit rules exist', () => {
  assert.ok(detailsCss.includes('#chapter-count .count-reel {'));
  assert.ok(detailsCss.includes('#chapter-count .count-digit {'));
  assert.ok(detailsCss.includes('#chapter-count .count-digit.roll {'));
  assert.ok(detailsCss.includes('@keyframes count-roll'));
});

test('reduced motion is driven by the data-motion attribute', () => {
  assert.ok(detailsCss.includes(":root[data-motion='reduce'] .chart-curves {"));
  assert.ok(detailsCss.includes(":root[data-motion='reduce'] #chapter #chapter-year,"));
  assert.ok(detailsCss.includes(":root[data-motion='reduce'] #chapter-count .count-digit {"));
});

test('details.css does not define stamp-in; it reuses theme.css', () => {
  assert.ok(!detailsCss.includes('@keyframes stamp-in'));
});
