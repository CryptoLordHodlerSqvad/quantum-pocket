import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readRepo = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

const helperCh11Table = () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  const start = helper.indexOf('  ch11: {');
  assert.ok(start >= 0, 'helper must have a ch11 table');
  return helper.slice(start, helper.indexOf('  },', start));
};

test('cards-test helper serves ch11 with its four anecdote moments', () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  assert.ok(helper.includes('ch11:'));
  assert.ok(helper.includes("'five-times': { at: 'history' }"));
});

test('cards-test helper maps every stepped ch11 anecdote to a moment with an at', () => {
  const chapter = JSON.parse(readRepo('data/chapters/ch11.json'));
  const table = helperCh11Table();
  const stepped = chapter.anecdotes.filter((anecdote) => 'step' in anecdote);
  assert.ok(stepped.length > 0);
  for (const anecdote of stepped) {
    assert.match(table, new RegExp(`'?${anecdote.id}'?: \\{ at: '\\w+'`), `${anecdote.id} needs a moment`);
  }
});
