import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('../../css/home.css', import.meta.url), 'utf8');
const timeline = readFileSync(new URL('../../css/timeline.css', import.meta.url), 'utf8');

function ruleOf(css, selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing rule ${selector}`);
  return css.slice(start, css.indexOf('}', start) + 1);
}

test('home header wraps when the title and language button do not fit', () => {
  assert.ok(ruleOf(home, '#home-header').includes('flex-wrap: wrap'));
});

test('language button stays on the right when the header wraps', () => {
  assert.ok(ruleOf(home, '#lang-toggle').includes('margin-left: auto'));
});

test('timeline line-heights are unitless so they scale with the font', () => {
  assert.equal(/line-height:\s*\d+px/.test(timeline), false);
});

test('home line-heights are unitless so they scale with the font', () => {
  assert.equal(/line-height:\s*\d+px/.test(home), false);
});
