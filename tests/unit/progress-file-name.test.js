import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileName } from '../../src/ui/progress-transfer.js';

test('fileName uses the local calendar date', () => {
  assert.equal(fileName(new Date(2026, 0, 5, 23, 59)), 'quantum-pocket-2026-01-05.json');
  assert.equal(fileName(new Date(2026, 11, 31, 0, 1)), 'quantum-pocket-2026-12-31.json');
});
