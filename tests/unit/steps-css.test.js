import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const stepsCss = await readFile(new URL('css/steps.css', root), 'utf8');
const indexHtml = await readFile(new URL('index.html', root), 'utf8');

test('steps.css styles the step point and result fade-in', () => {
  assert.ok(stepsCss.includes('.step-point'));
  assert.ok(stepsCss.includes('.step-result'));
});

test('steps.css turns the step animations off under reduced motion', () => {
  assert.ok(stepsCss.includes(":root[data-motion='reduce'] .step-point"));
  assert.ok(stepsCss.includes(":root[data-motion='reduce'] .step-result"));
  assert.ok(!stepsCss.includes('prefers-reduced-motion'));
});

test('steps.css sizes the step buttons to a 44px touch target', () => {
  assert.ok(stepsCss.includes('#steps button'));
  assert.ok(stepsCss.includes('min-height: 44px'));
});

test('index.html links steps.css right after chapter.css', () => {
  const chapter = '<link rel="stylesheet" href="./css/chapter.css">';
  const steps = '<link rel="stylesheet" href="./css/steps.css">';
  assert.ok(indexHtml.includes(`${chapter}\n${steps}\n`));
});
