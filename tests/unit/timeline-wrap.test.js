import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const timeline = readFileSync(new URL('../../css/timeline.css', import.meta.url), 'utf8');
const ch04 = readFileSync(new URL('../e2e/helpers/ch04.js', import.meta.url), 'utf8');
const journey = readFileSync(new URL('../e2e/ch04-journey.spec.js', import.meta.url), 'utf8');
const wonder = readFileSync(new URL('../e2e/ch04-wonder.spec.js', import.meta.url), 'utf8');

function ruleOf(css, selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing rule ${selector}`);
  return css.slice(start, css.indexOf('}', start) + 1);
}

test('timeline title breaks inside a word when it does not fit', () => {
  assert.ok(ruleOf(timeline, '.timeline-title').includes('overflow-wrap: anywhere'));
});

test('timeline question breaks inside a word when it does not fit', () => {
  assert.ok(ruleOf(timeline, '.timeline-question').includes('overflow-wrap: anywhere'));
});

test('chapter 4 helper exports settleStamp, waiting on the stamp animations', () => {
  assert.match(ch04, /export async function settleStamp\(page\)/);
  assert.ok(ch04.includes('getAnimations()'));
});

test('chapter 4 journey checks axe after the stamp settles', () => {
  assert.ok(journey.includes('await settleStamp(page);'));
});

test('chapter 4 wonder checks axe after the stamp settles', () => {
  assert.ok(wonder.includes('await settleStamp(page);'));
});
