import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const schematicCss = await readFile(new URL('css/schematic.css', root), 'utf8');

test('the bench views gap is 4px so the drawer fits above the action band', () => {
  const rule = schematicCss.match(/\.bench-views\s*\{([^}]*)\}/);
  assert.ok(rule, '.bench-views rule not found');
  assert.ok(rule[1].includes('gap: 4px'));
});
