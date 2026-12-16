import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mainActionFor } from '../../src/ui/chapter-actions.js';
import { isSnapshot } from '../../src/state/progress.js';

const source = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');

const handlers = {
  toHypotheses: () => {},
  retry: () => {},
  toExplore: () => {},
};

const snapshot = {
  stage: 'explore',
  hypothesis: 'quanta',
  tried: ['slit-a'],
  temperature: 0.5,
  challenges: ['c1'],
};

test('a steps chapter sends a verdict to the hypotheses, holding or not', () => {
  for (const holds of [false, true]) {
    const action = mainActionFor('verdict', { verdict: { holds } }, handlers, false, null, true);
    assert.equal(action.key, 'action.next');
    assert.equal(action.handler, handlers.toHypotheses);
  }
});

test('without the steps flag a verdict keeps the old actions', () => {
  const retry = mainActionFor('verdict', { verdict: { holds: false } }, handlers);
  assert.equal(retry.key, 'action.retry');
  assert.equal(retry.handler, handlers.retry);
  const explore = mainActionFor('verdict', { verdict: { holds: true } }, handlers);
  assert.equal(explore.key, 'action.explore');
  assert.equal(explore.handler, handlers.toExplore);
});

test('the snapshot accepts a step and chosen values', () => {
  assert.equal(isSnapshot({ ...snapshot, step: 3, chosen: { lummerPringsheim: 0.0000123 } }), true);
});

test('the snapshot rejects a negative step and a non-numeric chosen value', () => {
  assert.equal(isSnapshot({ ...snapshot, step: -1 }), false);
  assert.equal(isSnapshot({ ...snapshot, chosen: { a: 'x' } }), false);
});

test('the chapter screen wires the step view and stays within its line cap', () => {
  assert.ok(source.includes('createSteps('));
  assert.ok(source.includes('steps ? steps.view() : hypothesesView(context)'));
  assert.ok(source.split('\n').length <= 199);
});
