import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { checkSteps } from '../../src/chapters/schema-steps.js';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const ch09 = JSON.parse(await read('data/chapters/ch09.json'));
const HYPOTHESES = ch09.hypotheses.map((hypothesis) => hypothesis.id);
const downward = () => structuredClone(ch09.steps.find((step) => step.id === 'downward'));

test('steps-chart dispatches the classical engine to the ch09 step chart', async () => {
  const source = await read('src/ui/steps-chart.js');
  assert.ok(source.includes('classical: chamberStepChart'));
});

test('ch09 step chart reads its axis keys and draws the plate line from the lead', async () => {
  const source = await read('src/ui/ch09-step-chart.js');
  assert.ok(source.includes('thumbKeys'));
  assert.ok(source.includes('reference'));
});

test('step options are labelled by their own text when the vary says so', async () => {
  const source = await read('src/ui/steps-acts.js');
  assert.ok(source.includes('labelled'));
});

test('a choose step with a labelled flag that is not a boolean is an error', () => {
  const step = downward();
  step.vary.labelled = 'yes';
  assert.equal(checkSteps([step], HYPOTHESES).length, 1);
});

test('a choose step with a boolean labelled flag has no error', () => {
  const step = downward();
  step.vary.labelled = true;
  assert.deepEqual(checkSteps([step], HYPOTHESES), []);
});

test('the real ch09 steps pass the schema', () => {
  assert.deepEqual(checkSteps(ch09.steps, HYPOTHESES), []);
});
