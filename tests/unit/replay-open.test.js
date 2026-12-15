import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('open clears a pending restart', () => {
  const source = read('src/ui/chapter-screen.js');
  const body = source.slice(source.indexOf('open(snapshot = null) {'), source.indexOf('snapshot() {', source.indexOf('open(snapshot = null) {')));
  assert.ok(body.includes('restarting = false;'));
});
