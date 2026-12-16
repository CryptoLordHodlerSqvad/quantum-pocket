import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { plateTickStep } from '../../src/ui/ch04-step-chart.js';

test('plateTickStep picks the first nice step giving at most five ticks', () => {
  assert.equal(plateTickStep(468.5, 468.9), 0.1);
  assert.equal(plateTickStep(440, 500), 20);
  assert.equal(plateTickStep(392, 405), 5);
  assert.equal(plateTickStep(380, 700), 100);
});

test('steps-chart dispatches the step chart by chapter engine', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('STEP_CHARTS'));
  assert.ok(source.includes('radiation:'));
  assert.ok(source.includes('hydrogen:'));
  assert.ok(source.includes('no step chart for engine'));
});

test('ch04 step chart draws the plate class with wavelength labels', async () => {
  const source = await readFile(
    new URL('../../src/ui/ch04-step-chart.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes("'chart chart-plate'"));
  assert.ok(source.includes('ch04.axisX'));
  assert.ok(source.includes('maximumFractionDigits'));
});
