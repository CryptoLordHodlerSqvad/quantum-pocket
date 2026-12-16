import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const headerCss = await readFile(new URL('css/chapter-header.css', root), 'utf8');
const predictCss = await readFile(new URL('css/predict.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('the chapter nav wraps at 200% text and keeps Back and Notebook at the ends', () => {
  const body = ruleBody(headerCss, '.chapter-nav');
  assert.ok(body.includes('flex-wrap: wrap'));
  assert.ok(body.includes('justify-content: space-between'));
});

test('the chapter bar may wrap at large text', () => {
  const body = ruleBody(headerCss, '.chapter-bar');
  assert.ok(body.includes('flex-wrap: wrap'));
});

test('the predict bar grows with its label instead of a fixed width', () => {
  const body = ruleBody(predictCss, '.predict-bar');
  assert.ok(body.includes('min-width: 88px'));
  assert.ok(!/(^|[^-])width: 88px/.test(body));
});

test('the predict bars sit closer so two labels fit a 320 px screen at 200% text', () => {
  const body = ruleBody(predictCss, '.predict-bars');
  assert.ok(body.includes('gap: 24px'));
});

test('the predict bar labels wrap instead of overflowing at 200% text', () => {
  const body = ruleBody(predictCss, '.predict-bar-label');
  assert.ok(!body.includes('nowrap'));
  assert.ok(body.includes('text-align: center'));
});
