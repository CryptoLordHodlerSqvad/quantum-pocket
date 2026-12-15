import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const themeCss = await readFile(new URL('css/theme.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('the reference line at 1 is not dashed', () => {
  assert.ok(!ruleBody(themeCss, '.chart-reference').includes('stroke-dasharray'));
});

test('the reference line at 1 is a faint solid line', () => {
  const body = ruleBody(themeCss, '.chart-reference');
  assert.ok(body.includes('opacity: 0.5'));
  assert.ok(body.includes('stroke: var(--line)'));
});

test('the prediction stays the only dashed grey line', () => {
  assert.ok(ruleBody(themeCss, '.curve-ghost').includes('stroke-dasharray: 6 4'));
});

test('chapter.css has no chart-reference rule overriding theme.css', async () => {
  const chapterCss = await readFile(new URL('css/chapter.css', root), 'utf8');
  assert.ok(!chapterCss.includes('.chart-reference'));
});
