import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const photoCss = await readFile(new URL('css/photo.css', root), 'utf8');
const spectrumCss = await readFile(new URL('css/spectrum.css', root), 'utf8');
const notebookCss = await readFile(new URL('css/notebook-notes.css', root), 'utf8');
const orbitalsCss = await readFile(new URL('css/orbitals.css', root), 'utf8');
const baseCss = await readFile(new URL('css/base.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('.light-row wraps and .light-name breaks long words instead of running over the count', () => {
  assert.ok(ruleBody(photoCss, '.light-row').includes('flex-wrap: wrap'));
  assert.ok(ruleBody(photoCss, '.light-name').includes('overflow-wrap: anywhere'));
});

test('#explore-metals and #explore-series wrap their buttons and let them grow', () => {
  assert.ok(ruleBody(photoCss, '#explore-metals').includes('flex-wrap: wrap'));
  assert.ok(ruleBody(photoCss, '#explore-metals button').includes('flex: 1 1 auto'));
  assert.ok(ruleBody(spectrumCss, '#explore-series').includes('flex-wrap: wrap'));
  assert.ok(ruleBody(spectrumCss, '#explore-series button').includes('flex: 1 1 auto'));
});

test('the notebook panel keeps its padding clear of the left and right safe areas', () => {
  const body = ruleBody(notebookCss, '#notebook-panel');
  assert.ok(body.includes('env(safe-area-inset-left)'));
  assert.ok(body.includes('env(safe-area-inset-right)'));
});

test('a long notebook source wraps inside its page', () => {
  assert.ok(ruleBody(notebookCss, '#notebook-panel .chapter-source').includes('overflow-wrap: anywhere'));
});

test('a disabled ch08 step is shown with a dashed border, not opacity', () => {
  assert.ok(!orbitalsCss.includes('opacity'));
  const body = ruleBody(orbitalsCss, ".ch08-steps button[aria-disabled='true']:active");
  assert.ok(body.includes('border: 2px dashed var(--line)'));
});

test('.lab-row buttons grow to fit their text instead of a fixed height', () => {
  const body = ruleBody(baseCss, '.lab-row button');
  assert.ok(body.includes('min-height: 44px'));
  assert.ok(!/(^|[^-])height:\s*44px/.test(body));
});

test('the language and progress button pairs wrap and let their buttons grow', async () => {
  const settingsCss = await readFile(new URL('css/settings.css', root), 'utf8');
  const pairRule = settingsCss.match(/\.lang-pair,\s*\.progress-pair\s*\{([^}]*)\}/);
  assert.ok(pairRule, '.lang-pair, .progress-pair rule not found');
  assert.ok(pairRule[1].includes('flex-wrap: wrap'));
  const buttonRule = settingsCss.match(/\.lang-pair button,\s*\.progress-pair button\s*\{([^}]*)\}/);
  assert.ok(buttonRule, '.lang-pair button, .progress-pair button rule not found');
  assert.ok(buttonRule[1].includes('flex: 1 1 auto'));
});
