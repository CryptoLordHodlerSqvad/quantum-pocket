import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const predictCss = await readFile(new URL('css/predict.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('the predict axis has an 8 px gap', () => {
  const body = ruleBody(predictCss, '#predict-axis');
  assert.ok(body.includes('gap: 8px'));
});

test('the reading keeps its margin and has a 1.1 line height against #chapter p', () => {
  const body = ruleBody(predictCss, '#chapter #predict-value');
  assert.ok(body.includes('margin: 0'));
  assert.ok(body.includes('line-height: 1.1'));
});

test('the predict bar is no longer 112 px high', () => {
  const body = ruleBody(predictCss, '.predict-bar');
  assert.ok(!body.includes('height: 112px'));
});
