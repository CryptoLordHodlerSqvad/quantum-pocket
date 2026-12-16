import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../../src/ui/ch08-explore.js', import.meta.url), 'utf8');
const body = source.slice(source.indexOf('function view()'), source.indexOf('function restore('));

test('ch08 explore view appends the n / l / m rows before the cloud box', () => {
  assert.ok(body.includes('root.append(rowsElement, box);'));
});

test('ch08 explore view places the rows before the turns and the strip', () => {
  const rows = body.indexOf('rowsElement');
  assert.ok(rows < body.indexOf('turns.element'));
  assert.ok(rows < body.indexOf('strip.element'));
});
