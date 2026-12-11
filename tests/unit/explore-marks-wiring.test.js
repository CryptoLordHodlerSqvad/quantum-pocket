import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const explore = readFileSync(new URL('../../src/ui/chapter-explore.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../../css/explore.css', import.meta.url), 'utf8');
const viewBody = explore.slice(explore.indexOf('function view()'));

test('explore imports the marks module', () => {
  assert.match(explore, /from '\.\/explore-marks\.js'/);
});

test('explore view places the strip, then the marks, then the controls', () => {
  const strip = viewBody.indexOf('strip.element');
  const marks = viewBody.indexOf('marks.element');
  const controls = viewBody.indexOf('controlRow(');
  assert.ok(strip !== -1 && marks !== -1 && controls !== -1);
  assert.ok(strip < marks);
  assert.ok(marks < controls);
});

test('explore names the nearest mark in the spoken value', () => {
  assert.ok(explore.includes('aria-valuetext'));
  assert.ok(explore.includes("t('explore.slider')"));
  assert.ok(!explore.includes('setAttribute(\'aria-label\', valueText)'));
});

test('explore updates the marks on refresh and exposes their state', () => {
  assert.ok(explore.includes('marks.update(temperature, done)'));
  assert.ok(explore.includes('marks: marks.state()'));
});

test('explore colour note includes the mark note', () => {
  assert.ok(explore.includes('ch01.explore.markNote'));
});

test('explore.css styles the marks row, ticks and the near mark', () => {
  assert.ok(css.includes('.explore-marks'));
  assert.ok(css.includes('.explore-tick'));
  assert.ok(css.includes('.explore-mark.near'));
  assert.ok(css.includes('var(--f)'));
});
