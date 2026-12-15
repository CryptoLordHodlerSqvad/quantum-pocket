import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/ui/settings-controls.js', import.meta.url), 'utf8');

test('settings controls take the language list from SUPPORTED', () => {
  assert.ok(source.includes('SUPPORTED'));
  assert.ok(!source.includes("['it', 'en']"));
});
