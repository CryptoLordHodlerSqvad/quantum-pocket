import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('steps-chart dispatches the waves engine to the ch07 step chart', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('waves: wavesStepChart'));
});

test('ch07 step chart labels both axes and scales y by the run maximum', async () => {
  const source = await readFile(
    new URL('../../src/ui/ch07-step-chart.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('ch07.step.axisX'));
  assert.ok(source.includes('ch07.step.axisY'));
  assert.ok(source.includes('run.yMax'));
});
