import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readRepo = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

const SPECS = [
  'aid-retest', 'aid', 'back', 'bench-reenter', 'ch01-journey', 'ch01', 'details', 'fluid', 'idle',
  'layout', 'measure-legend', 'notebook-dot', 'notebook-open', 'notebook', 'no-webgl', 'panel-back',
  'prediction-outcome-reload', 'prediction-outcome', 'predict-layout', 'story-hypotheses',
  'terms-screens', 'verdict-earlier',
];

test('cards-test helper serves chapter 1 without steps', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes('data/chapters/ch01.json'));
  assert.ok(helper.includes('delete chapter.steps'));
  assert.ok(helper.includes('delete anecdote.step'));
  assert.ok(helper.includes('route.fulfill'));
});

test('card-flow specs import test and expect from the helper', () => {
  for (const name of SPECS) {
    const source = readRepo(`tests/e2e/${name}.spec.js`);
    assert.ok(source.includes("from './helpers/cards-test.js'"), `${name} must import from the helper`);
  }
});
