import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [home, homeCss, index, settingsCss] = await Promise.all([
  readFile(new URL('src/ui/home.js', root), 'utf8'),
  readFile(new URL('css/home.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('css/settings.css', root), 'utf8'),
]);

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('home builds a header with the title and the other-language button', () => {
  assert.ok(home.includes('lang-toggle'));
  assert.ok(home.includes('home-header'));
  assert.ok(home.includes("t('app.title')"));
  assert.ok(!home.includes('languagePair'));
  assert.ok(!home.includes('aria-pressed'));
});

test('home.css styles the header, title and language button', () => {
  assert.ok(ruleBody(homeCss, '#home-header').includes('min-height: 48px'));
  assert.ok(ruleBody(homeCss, '.home-title').includes('font-weight: 700'));
  assert.ok(ruleBody(homeCss, '#lang-toggle').includes('min-height: 44px'));
  assert.ok(ruleBody(homeCss, '#lang-toggle .globe').includes('flex: none'));
});

test('index.html links home.css right after timeline.css', () => {
  assert.ok(index.includes('<link rel="stylesheet" href="./css/timeline.css">\n<link rel="stylesheet" href="./css/home.css">'));
});

test('settings.css no longer styles the home #shell-lang', () => {
  assert.ok(!settingsCss.includes('#shell-lang'));
});
