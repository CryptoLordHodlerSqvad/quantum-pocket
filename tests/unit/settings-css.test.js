import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const settingsCss = await readFile(new URL('css/settings.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('a pressed switch is filled with the accent, not only outlined', () => {
  const body = ruleBody(settingsCss, "#motion-toggle[aria-pressed='true']");
  assert.ok(body.includes('background: var(--accent)'));
  assert.ok(body.includes('color: var(--bg)'));
});

test('#shell-lang is fixed at the top, below the safe area', () => {
  const body = ruleBody(settingsCss, '#shell-lang');
  assert.ok(body.includes('position: fixed'));
  assert.ok(body.includes('top: calc(env(safe-area-inset-top) + 16px)'));
});
