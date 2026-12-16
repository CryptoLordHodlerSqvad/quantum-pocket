import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const details = readFileSync(new URL('../../css/details.css', import.meta.url), 'utf8');

function ruleOf(css, selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing rule ${selector}`);
  return css.slice(start, css.indexOf('}', start) + 1);
}

const summary = '#chapter .chapter-card-source > summary';

test('card source summary hides the native marker and is underlined', () => {
  const rule = ruleOf(details, summary);
  assert.ok(rule.includes('list-style: none'));
  assert.ok(rule.includes('text-decoration: underline'));
  assert.ok(ruleOf(details, `${summary}::-webkit-details-marker`).includes('display: none'));
});

test('card source summary shows a closed marker before the text', () => {
  assert.ok(ruleOf(details, `${summary}::before`).includes("content: '▸'"));
});

test('card source summary shows an open marker when expanded', () => {
  assert.ok(ruleOf(details, '#chapter .chapter-card-source[open] > summary::before').includes("content: '▾'"));
});

test('button after the chart thumbnail inside a card has a top margin', () => {
  assert.ok(ruleOf(details, '#chapter .chapter-card > .chart-thumb + button').includes('margin-top: 12px'));
});
