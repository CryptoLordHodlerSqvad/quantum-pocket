import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [predictCss, indexHtml] = await Promise.all([
  readFile(new URL('css/predict.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
]);

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('the predict bar is 112 px high with a grid of fill and label', () => {
  const body = ruleBody(predictCss, '.predict-bar');
  assert.ok(body.includes('height: 112px'));
  assert.ok(body.includes('grid-template-rows: 1fr auto'));
});

test('the guess bar is dashed with the accent', () => {
  const body = ruleBody(predictCss, '.predict-bar-fill.guess');
  assert.ok(body.includes('border: 2px dashed var(--accent)'));
});

test('the reading is set in 32 px type', () => {
  const body = ruleBody(predictCss, '#predict-value');
  assert.ok(body.includes('font-size: 32px'));
});

test('the more button has 48 px targets', () => {
  const body = ruleBody(predictCss, '#predict-more');
  assert.ok(body.includes('min-height: 48px'));
});

test('the lock button is filled with the accent', () => {
  const body = ruleBody(predictCss, '#predict-lock');
  assert.ok(body.includes('background: var(--accent)'));
});

test('index.html loads predict.css after switch.css', () => {
  const links = [...indexHtml.matchAll(/href="\.\/css\/([^"]+)"/g)].map((m) => m[1]);
  const i = links.indexOf('switch.css');
  assert.equal(links[i + 1], 'predict.css');
});
