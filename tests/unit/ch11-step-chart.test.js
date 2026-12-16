import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('steps-chart dispatches the interferometer engine to the ch11 step chart', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('interferometer: interferometerStepChart'));
});

test('ch11 step chart labels the plate and gates axes and scales y by the run maximum', async () => {
  const source = await readFile(
    new URL('../../src/ui/ch11-step-chart.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('ch11.step.plateX'));
  assert.ok(source.includes('ch11.step.gatesY'));
  assert.ok(source.includes('ch11.axisX'));
  assert.ok(source.includes('run.yMax'));
});
