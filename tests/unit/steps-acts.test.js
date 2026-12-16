import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/ui/steps-acts.js', import.meta.url), 'utf8');

test('steps-acts exports actNodes', () => {
  assert.match(source, /export function actNodes\(/);
});

test('steps-acts renders the four acts with their hooks', () => {
  for (const marker of [
    'data-bet',
    'data-value',
    'step-go',
    'step-series',
    'overlayRuns(',
    'runStep(',
    'resultBlock(',
  ]) {
    assert.ok(source.includes(marker), `missing ${marker}`);
  }
});
