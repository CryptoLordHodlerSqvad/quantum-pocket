import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialView } from '../../src/ui/bench-view-switch.js';

test('a bench without a schematic opens on the 3D view or on none', () => {
  assert.equal(initialView({ hasSchematic: false, has3d: true, chosen: 'schematic' }), '3d');
  assert.equal(initialView({ hasSchematic: false, has3d: true, chosen: null }), '3d');
  assert.equal(initialView({ hasSchematic: false, has3d: false, chosen: null }), null);
});

test('the bench switch is built only when a stage and a schematic both exist', () => {
  const source = readFileSync(new URL('../../src/ui/bench-views.js', import.meta.url), 'utf8');
  assert.ok(source.includes('stage && schematic ? createViewSwitch('));
  assert.ok(source.includes('chapter.schematic ? createSchematic('));
});
