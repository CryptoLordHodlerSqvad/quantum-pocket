import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const homeCss = await readFile(new URL('css/home.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('#lang-toggle is compact enough to keep the title row at 360 px', () => {
  const body = ruleBody(homeCss, '#lang-toggle');
  assert.ok(body.includes('padding: 0 12px'));
  assert.ok(body.includes('gap: 6px'));
  assert.ok(body.includes('min-height: 44px'));
  assert.ok(body.includes('margin-left: auto'));
});
