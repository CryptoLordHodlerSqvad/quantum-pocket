import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('steps-chart dispatches the compton engine to the ch06 step chart', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('compton: spectrumStepChart'));
});

test('ch06 step chart labels both axes and draws no y ticks', async () => {
  const source = await readFile(
    new URL('../../src/ui/ch06-step-chart.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('ch06.axisX'));
  assert.ok(source.includes('ch06.axisY'));
  assert.ok(source.includes('y: []'));
});
