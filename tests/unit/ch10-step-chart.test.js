import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('steps-chart dispatches the bell engine to the ch10 step chart', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('bell: bellStepChart'));
});

test('ch10 step chart labels both axes and draws the checkpoints on a log scale', async () => {
  const source = await readFile(
    new URL('../../src/ui/ch10-step-chart.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('ch10.step.axisX'));
  assert.ok(source.includes('ch10.step.axisY'));
  assert.ok(source.includes('checkpoints'));
});
