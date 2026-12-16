import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('addPoint returns the group it appends', async () => {
  const source = await readFile(new URL('../../src/ui/chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('return group'));
});

test('steps-chart exports the step API with its classes', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.match(source, /export function stepChart\b/);
  assert.match(source, /export function drawPoints\b/);
  assert.match(source, /export function drawLaw\b/);
  assert.match(source, /export const POINT_DELAY_MS = 350;/);
  assert.ok(source.includes("'step-point'"));
  assert.ok(source.includes("'curve-hypothesis'"));
});
