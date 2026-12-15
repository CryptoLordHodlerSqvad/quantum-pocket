import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [settingsCss, switchCss, indexHtml] = await Promise.all([
  readFile(new URL('css/settings.css', root), 'utf8'),
  readFile(new URL('css/switch.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
]);

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('settings.css has no faded or motion-toggle rule', () => {
  assert.ok(!settingsCss.includes('opacity'));
  assert.ok(!settingsCss.includes('#motion-toggle'));
});

test('the checked switch track is filled with the accent', () => {
  const body = ruleBody(switchCss, ".switch[aria-checked='true'] .switch-track");
  assert.ok(body.includes('background: var(--accent)'));
});

test('the checked knob slides to the right', () => {
  const body = ruleBody(switchCss, ".switch[aria-checked='true'] .switch-track::after");
  assert.ok(body.includes('translateX(18px)'));
});

test('switch.css never uses opacity', () => {
  assert.ok(!switchCss.includes('opacity'));
});

test('reduce motion disables switch transitions', () => {
  const rule = switchCss.match(/:root\[data-motion='reduce'\] \.switch-track[^{]*\{([^}]*)\}/);
  assert.ok(rule, 'reduce-motion rule not found');
  assert.ok(rule[1].includes('transition: none'));
});

test('index.html loads switch.css right after theme.css', () => {
  const links = [...indexHtml.matchAll(/href="\.\/css\/([^"]+)"/g)].map((m) => m[1]);
  const i = links.indexOf('theme.css');
  assert.equal(links[i + 1], 'switch.css');
});
