import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../css/scatter.css', import.meta.url), 'utf8');

test('.ch03-count wraps so the two counter spans fit at 320 px with 200 % text', () => {
  const block = css.match(/\.ch03-count\s*\{([^}]*)\}/);
  assert.ok(block, 'the .ch03-count rule exists');
  assert.match(block[1], /flex-wrap:\s*wrap/);
});
