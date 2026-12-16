import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const schematicCss = await readFile(new URL('css/schematic.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('SVG callout and dimension text is sized in drawing units, not rem', () => {
  const body = ruleBody(schematicCss, '.schematic-callout text, .schematic-dim text');
  assert.ok(body.includes('font-size: 12px'));
  assert.ok(!/rem|em|var\(--fs/.test(body));
});

test('the scale line takes the legend size through #chapter', () => {
  assert.ok(ruleBody(schematicCss, '#chapter .schematic-scale').includes('font-size: var(--fs-s)'));
});
