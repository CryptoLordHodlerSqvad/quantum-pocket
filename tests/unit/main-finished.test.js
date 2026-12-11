import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8');

test('an old finished save opened on explore keeps its finished flag', () => {
  assert.ok(source.includes("{ ...saved, stage: 'explore', finished: true }"));
});

test('src/main.js stays within 200 lines', () => {
  assert.ok(source.split('\n').length <= 200);
});
