import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('steps-chart dispatches the scattering engine to the ch03 step chart', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('scattering: scatteringStepChart'));
});

test('ch03 step chart labels both axes and formats the log y scale', async () => {
  const source = await readFile(
    new URL('../../src/ui/ch03-step-chart.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('ch03.axisX'));
  assert.ok(source.includes('ch03.axisY'));
  assert.ok(source.includes('10 ** value'));
});
