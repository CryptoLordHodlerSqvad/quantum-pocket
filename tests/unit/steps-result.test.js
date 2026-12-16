import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/ui/steps-result.js', import.meta.url), 'utf8');

test('steps-result exports resultBlock', () => {
  assert.match(source, /export function resultBlock\(/);
});

test('steps-result builds the result parts and uses betOutcome', () => {
  for (const marker of [
    'step-bet-line',
    'step-conclusion',
    'step-today',
    'step-reason',
    'step-next',
    'action.explore',
    'betOutcome(',
  ]) {
    assert.ok(source.includes(marker), `missing ${marker}`);
  }
});
