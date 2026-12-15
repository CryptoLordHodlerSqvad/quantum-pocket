import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [plateCss, indexHtml, environmentsCss] = await Promise.all([
  readFile(new URL('css/plate.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('css/environments.css', root), 'utf8'),
]);

test('index.html links plate.css right after details.css and explore.css stays last', () => {
  const links = [...indexHtml.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  const i = links.indexOf('./css/details.css');
  assert.equal(links[i + 1], './css/plate.css');
  assert.equal(links.at(-1), './css/explore.css');
});

test('plate.css styles the chapter counter with mono font, surface and line border', () => {
  assert.ok(plateCss.includes("[data-style='plate'] #chapter-count {"));
  assert.ok(plateCss.includes('font-family: var(--font-mono);'));
  assert.ok(plateCss.includes('background: var(--surface);'));
  assert.ok(plateCss.includes('border: 1px solid var(--line);'));
});

test('plate.css has no filter, shadow, animation, SVG target or hex colour', () => {
  const text = plateCss.replaceAll('#chapter-count', '');
  for (const word of ['filter', 'blur', 'shadow', 'glow', 'opacity', 'animation', 'svg', 'circle', 'path']) {
    assert.ok(!text.includes(word), `plate.css must not contain ${word}`);
  }
  assert.doesNotMatch(text, /#[0-9a-f]{3,8}\b/i);
});

test('the plate environment has no paper grid', () => {
  const block = environmentsCss.match(/\[data-style='plate'\] \{[^}]*\}/)?.[0] ?? '';
  assert.ok(block.includes('--grid: transparent;'));
});
