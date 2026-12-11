import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [exploreCss, chapterCss, themeCss, indexHtml] = await Promise.all([
  readFile(new URL('css/explore.css', root), 'utf8'),
  readFile(new URL('css/chapter.css', root), 'utf8'),
  readFile(new URL('css/theme.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
]);

test('index.html loads explore.css last, after predict.css', () => {
  const links = [...indexHtml.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(links.at(-1), './css/explore.css');
  const i = links.indexOf('./css/switch.css');
  assert.equal(links[i + 1], './css/predict.css');
});

test('the old explore swatch rule is gone from chapter.css and theme.css', () => {
  assert.ok(!chapterCss.includes('#explore-colour'));
  assert.ok(!themeCss.includes('#explore-colour'));
});

test('the box is clamped to the viewport above the controls', () => {
  assert.ok(exploreCss.includes('#explore-box'));
  assert.ok(exploreCss.includes('100svh - 432px'));
});

test('the strip marks completion with a green border', () => {
  assert.ok(exploreCss.includes('#explore-strip.done'));
});

test('the controls keep 48 px targets', () => {
  assert.ok(exploreCss.includes('min-height: 48px'));
});

test('the object is static: no blur, filter or animation', () => {
  assert.ok(!exploreCss.includes('blur('));
  assert.ok(!exploreCss.includes('filter:'));
  assert.ok(!exploreCss.includes('animation'));
});

test('the explore label has no chip background', () => {
  assert.ok(!/\.explore-label \{[^}]*background/.test(exploreCss));
});

test('explore label margins beat #chapter p', () => {
  assert.ok(exploreCss.includes('#explore-box #explore-value'));
  assert.ok(exploreCss.includes('#explore-box .explore-note'));
});
