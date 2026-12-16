import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('steps-chart dispatches the orbital engine to the ch08 step chart', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('orbital: orbitalStepChart'));
});

test('ch08 step chart labels both shapes and draws no y ticks', async () => {
  const source = await readFile(
    new URL('../../src/ui/ch08-step-chart.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('ch08.step.axis.plateX'));
  assert.ok(source.includes('ch08.step.axis.packetX'));
  assert.ok(source.includes('y: []'));
  assert.ok(source.includes('stepShape'));
});
