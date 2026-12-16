import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const headerCss = await readFile(new URL('css/chapter-header.css', root), 'utf8');
const chapterCss = await readFile(new URL('css/chapter.css', root), 'utf8');
const indexHtml = await readFile(new URL('index.html', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('the chapter nav spreads Back and Notebook to the two ends', () => {
  const body = ruleBody(headerCss, '.chapter-nav');
  assert.ok(body.includes('justify-content: space-between'));
});

test('the chapter bar may wrap onto a second row', () => {
  const body = ruleBody(headerCss, '.chapter-bar');
  assert.ok(body.includes('flex-wrap: wrap'));
});

test('the step grows from a 10rem basis, so at normal text it shares the row with the depth button', () => {
  const body = ruleBody(headerCss, '.chapter-bar #chapter-step');
  assert.ok(body.includes('flex: 1 1 10rem'));
});

test('chapter.css no longer holds the header bar rules', () => {
  assert.ok(!chapterCss.includes('.chapter-bar'));
});

test('index.html loads chapter-header.css right after chapter.css', () => {
  const chapter = indexHtml.indexOf('href="./css/chapter.css"');
  const header = indexHtml.indexOf('href="./css/chapter-header.css"');
  assert.ok(chapter !== -1 && header > chapter);
});
