import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const readRepo = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

const SPECS = [
  'aid-retest', 'aid', 'back', 'bench-reenter', 'ch01-journey', 'ch01', 'details', 'fluid', 'idle',
  'layout', 'measure-legend', 'notebook-dot', 'notebook-open', 'notebook', 'no-webgl', 'panel-back',
  'prediction-outcome-reload', 'prediction-outcome', 'predict-layout', 'story-hypotheses',
  'terms-screens', 'verdict-earlier',
];

test('cards-test helper serves chapter 1 without steps', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes('data/chapters/${id}.json'));
  assert.ok(helper.includes('delete chapter.steps'));
  assert.ok(helper.includes('delete anecdote.step'));
  assert.ok(helper.includes('route.fulfill'));
});

test('cards-test helper reads the chapter from disk, not the network', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(!helper.includes('route.fetch'));
  assert.ok(helper.includes('readFileSync'));
});

test('cards-test helper maps the anecdotes back to their original moments', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes("'wien-necessary'"));
  assert.ok(helper.includes("'same-session'"));
  assert.ok(helper.includes('export async function stripSteps'));
});

test('cards-test helper serves chapter 4 without steps', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes('ch04:'));
  assert.ok(helper.includes("'fifth-line'"));
});

test('cards-test helper maps every chapter 2 anecdote with a step', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes('ch02:'));
  assert.ok(helper.includes('habicht:'));
  assert.ok(helper.includes('gas:'));
  const line = helper.match(/^\s*ch02: \{(.*)\},$/m)?.[1];
  assert.ok(line, 'ch02 entry must sit on one line');
  const mapped = [...line.matchAll(/([\w-]+): \{/g)].map((match) => match[1]);
  const chapter = JSON.parse(readRepo('data/chapters/ch02.json'));
  for (const anecdote of chapter.anecdotes.filter((item) => 'step' in item)) {
    assert.ok(mapped.includes(anecdote.id), `${anecdote.id} must map back to its moment`);
  }
});

test('card-flow specs import test and expect from the helper', () => {
  for (const name of SPECS) {
    const source = readRepo(`tests/e2e/${name}.spec.js`);
    assert.ok(source.includes("from './helpers/cards-test.js'"), `${name} must import from the helper`);
  }
});

test('only the chapter 1 steps specs and helper-backed specs use the helper', () => {
  const HELPER = "from './helpers/cards-test.js'";
  const PLAYWRIGHT_TEST = /import \{[^}]*\btest\b[^}]*\} from '@playwright\/test'/;
  const specs = readdirSync(new URL('../../tests/e2e/', import.meta.url)).filter((file) => file.endsWith('.spec.js'));
  for (const file of specs) {
    const source = readRepo(`tests/e2e/${file}`);
    if (file.endsWith('-steps.spec.js') || file.startsWith('ch01-steps') || file.startsWith('onboarding-')) {
      assert.ok(!source.includes(HELPER), `${file} must not import from the helper`);
    } else if (!source.includes(HELPER)) {
      assert.ok(!PLAYWRIGHT_TEST.test(source), `${file} must not import test from @playwright/test`);
    }
  }
});

test('cards-test helper serves chapter 5 without steps', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes('ch05: {}'));
});

test('cards-test helper serves chapter 7 without steps', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes('ch07:'));
  assert.ok(helper.includes("'first-bump': { at: 'history' }"));
});

test('cards-test helper serves chapter 10 without steps', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes('ch10:'));
  assert.ok(helper.includes("brandeis: { at: 'history' }"));
});
