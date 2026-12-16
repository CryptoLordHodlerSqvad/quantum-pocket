import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSteps } from '../../src/ui/steps-view.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));
const noop = () => {};

function create() {
  return createSteps({
    doc: null,
    t: (key) => key,
    chapter,
    seed: 1,
    depth: () => null,
    tried: [],
    onTest: noop,
    onStep: noop,
    onDone: noop,
    refresh: noop,
  });
}

test('steps start at the first step in the ask phase', () => {
  assert.deepEqual(create().state(), { index: 0, id: 'paschen', act: 'bet', phase: 'ask', assembled: false });
});

test('restore moves to the saved step', () => {
  const steps = create();
  steps.restore({ step: 3 });
  assert.equal(steps.state().id, 'rayleigh');
});

test('snapshot returns the step and the chosen values after restore', () => {
  const steps = create();
  steps.restore({ step: 1, chosen: { lummerPringsheim: 0.0000123 } });
  assert.deepEqual(steps.snapshot(), { step: 1, chosen: { lummerPringsheim: 0.0000123 } });
});

test('reset goes back to the first step', () => {
  const steps = create();
  steps.restore({ step: 2 });
  steps.reset();
  assert.equal(steps.state().index, 0);
});

test('restore clamps a saved step to the sequence', () => {
  const steps = create();
  steps.restore({ step: 99 });
  assert.equal(steps.state().index, 4);
  steps.restore({ step: -2 });
  assert.equal(steps.state().index, 0);
  steps.restore({ step: 'x' });
  assert.equal(steps.state().index, 0);
});

test('benchReady marks the bench assembled until the step is reset', () => {
  const steps = create();
  steps.restore({ step: 2 });
  assert.equal(steps.state().assembled, false);
  steps.benchReady();
  assert.equal(steps.state().assembled, true);
  steps.reset();
  assert.equal(steps.state().assembled, false);
});

test('steps-view no longer infers the bench step from the tried laws', () => {
  const source = readFileSync(new URL('../../src/ui/steps-view.js', import.meta.url), 'utf8');
  assert.equal(source.includes('tried'), false);
});
