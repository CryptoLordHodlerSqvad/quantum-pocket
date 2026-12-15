import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const html = await readFile(new URL('index.html', root), 'utf8');
const schematicCss = await readFile(new URL('css/schematic.css', root), 'utf8');
const environmentsCss = await readFile(new URL('css/environments.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

function labBlocks(css) {
  return [...css.matchAll(/\[data-style='lab'\]\s*\{([^}]*)\}/g)].map((m) => m[1]);
}

test('index.html loads schematic.css right after bench.css', () => {
  const bench = '<link rel="stylesheet" href="./css/bench.css">\n';
  assert.ok(html.includes(`${bench}<link rel="stylesheet" href="./css/schematic.css">\n`));
});

test('the lit slot is a solid mark outline and the empty slot is dashed', () => {
  assert.ok(ruleBody(schematicCss, '.schematic-slot.lit').includes('stroke: var(--mark)'));
  assert.ok(ruleBody(schematicCss, '.schematic-slot.lit').includes('stroke-dasharray: none'));
  assert.ok(ruleBody(schematicCss, '.schematic-slot').includes('stroke-dasharray: 6 4'));
});

test('the ghost instrument is drawn in the mark colour', () => {
  assert.ok(ruleBody(schematicCss, '.schematic-ghost').includes('stroke: var(--mark)'));
});

test('the bench switch buttons are at least 44px tall', () => {
  assert.ok(ruleBody(schematicCss, '.bench-switch-btn').includes('min-height: 44px'));
});

test('schematic.css has no hex colour, rgb(), filter, animation or blur', () => {
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(schematicCss));
  assert.ok(!schematicCss.includes('rgb('));
  assert.ok(!schematicCss.includes('filter'));
  assert.ok(!schematicCss.includes('animation'));
  assert.ok(!schematicCss.includes('blur'));
});

test('both the light and the dark lab blocks declare --mark', () => {
  const blocks = labBlocks(environmentsCss);
  assert.equal(blocks.length, 2);
  for (const block of blocks) assert.ok(block.includes('--mark:'));
});

test('schematic.css stays under 199 lines', () => {
  assert.ok(schematicCss.split('\n').length <= 200);
});
