import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const headerCss = await readFile(new URL('css/chapter-header.css', root), 'utf8');

const selector = '#chapter:has(#explore-box) .chapter-header h1';

function ruleBody(css, sel) {
  const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${sel} rule not found`);
  return rule[1];
}

test('the explore stage has a visually hidden chapter title rule', () => {
  assert.ok(headerCss.includes(selector));
});

test('the hidden title is clipped, not removed from the accessibility tree', () => {
  const body = ruleBody(headerCss, selector);
  assert.ok(body.includes('clip-path: inset(50%)'));
  assert.ok(body.includes('position: absolute'));
});

test('the hidden title is never display: none', () => {
  const body = ruleBody(headerCss, selector);
  assert.ok(!body.includes('display: none'));
});
