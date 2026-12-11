import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const parts = await readFile(new URL('src/ui/explore-parts.js', root), 'utf8');

test('the explore buttons show − and + with words in aria-label', () => {
  assert.ok(parts.includes("'−'"));
  assert.ok(parts.includes("'+'"));
  assert.ok(parts.includes('aria-label'));
  assert.ok(parts.includes("t('explore.colder')"));
  assert.ok(parts.includes("t('explore.hotter')"));
});
