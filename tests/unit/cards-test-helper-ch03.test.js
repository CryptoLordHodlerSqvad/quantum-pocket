import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readRepo = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

const helperCh03Table = () => {
  const helper = readRepo('tests/e2e/helpers/cards-test.js');
  const start = helper.indexOf('  ch03: {');
  assert.ok(start >= 0, 'helper must have a ch03 table');
  return helper.slice(start, helper.indexOf('  },', start));
};

test('cards-test helper maps every stepped ch03 anecdote to a moment with an at', () => {
  const chapter = JSON.parse(readRepo('data/chapters/ch03.json'));
  const table = helperCh03Table();
  const stepped = chapter.anecdotes.filter((anecdote) => 'step' in anecdote);
  assert.ok(stepped.length > 0);
  for (const anecdote of stepped) {
    assert.match(table, new RegExp(`'?${anecdote.id}'?: \\{ at: '\\w+'`), `${anecdote.id} needs a moment`);
  }
});
