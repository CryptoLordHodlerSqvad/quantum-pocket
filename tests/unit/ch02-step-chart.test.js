import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { photoTickStep } from '../../src/ui/ch02-step-chart.js';

test('photoTickStep picks the first nice step giving at most five ticks', () => {
  assert.equal(photoTickStep(1100, 1550), 100);
  assert.equal(photoTickStep(650, 1300), 200);
  assert.equal(photoTickStep(0, 75), 20);
  assert.equal(photoTickStep(0, 3), 1);
  assert.equal(photoTickStep(0, 0.5), 0.5);
});

test('steps-chart dispatches the photoelectric step chart', async () => {
  const source = await readFile(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.ok(source.includes('photoelectric: photoStepChart'));
});

test('ch02 step chart draws the photo class with frequency and intensity labels', async () => {
  const source = await readFile(
    new URL('../../src/ui/ch02-step-chart.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes("'chart chart-photo'"));
  assert.ok(source.includes('ch02.step.axisIntensity'));
  assert.ok(source.includes('ch02.axisX'));
  assert.ok(source.includes('ch02.axisY'));
});
