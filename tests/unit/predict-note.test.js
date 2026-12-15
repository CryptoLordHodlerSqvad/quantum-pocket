import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = readFileSync(
  fileURLToPath(new URL('../../src/ui/chapter-views.js', import.meta.url)),
  'utf8',
);

function predictViewBody() {
  const start = source.indexOf('export function predictView(');
  const end = source.indexOf('\n}', start);
  return source.slice(start, end);
}

test('predict note sits after the axis prediction controls', () => {
  const body = predictViewBody();
  assert.ok(body.includes('.append(note'));
  assert.ok(!body.includes('.prepend('));
});
