import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const [plateCss, orbitalsCss, indexHtml] = await Promise.all([
  readFile(new URL('css/plate.css', root), 'utf8'),
  readFile(new URL('css/orbitals.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
]);

test('the explore box and 3D stage sit on the solid glass, never a gradient', () => {
  const start = plateCss.indexOf("[data-style='plate'] #explore-box,\n[data-style='plate'] .explore-stage {");
  assert.ok(start >= 0);
  const block = plateCss.slice(start, plateCss.indexOf('}', start));
  assert.ok(block.includes('background: var(--glass);'));
  assert.ok(!block.includes('gradient'));
});

test('the chart inside the explore box beats the chapter-stage chart rule', () => {
  assert.ok(plateCss.includes("[data-style='plate'] #chapter-stage #explore-box .chart {"));
});

test('the explore label and strip use the mono face', () => {
  assert.ok(plateCss.includes("[data-style='plate'] .explore-label,\n[data-style='plate'] #explore-strip {\n  font-family: var(--font-mono);"));
});

test('orbitals.css has no hex colour and reads the glass token', () => {
  assert.doesNotMatch(orbitalsCss, /#[0-9a-f]{6}\b/i);
  assert.ok(orbitalsCss.includes('background: var(--glass);'));
});

test('plate.css is still linked after details.css and explore.css stays last', () => {
  const links = [...indexHtml.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(links[links.indexOf('./css/details.css') + 1], './css/plate.css');
  assert.equal(links.at(-1), './css/explore.css');
});
