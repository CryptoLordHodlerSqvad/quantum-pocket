import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createNotebook,
  knownNotebook,
  pageId,
  pages,
  unlockedBy,
} from '../../src/game/notebook.js';

const ch01 = JSON.parse(
  readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'),
);

test('unlockedBy maps each moment to its anecdotes', () => {
  assert.deepEqual(unlockedBy(ch01, 'read', null), ['ch01/beckmann']);
  assert.deepEqual(unlockedBy(ch01, 'bench', null), ['ch01/rock-salt-plate']);
  assert.deepEqual(unlockedBy(ch01, 'explore', null), ['ch01/rubens-visit']);
  assert.deepEqual(unlockedBy(ch01, 'verdict', 'wien'), ['ch01/infinity', 'ch01/wien-necessary']);
  assert.deepEqual(unlockedBy(ch01, 'verdict', 'planck'), ['ch01/same-session']);
  assert.deepEqual(unlockedBy(ch01, 'history', null), ['ch01/electron-charge', 'ch01/despair']);
  assert.deepEqual(unlockedBy(ch01, 'predict', null), []);
  assert.deepEqual(unlockedBy(ch01, 'nature', null), []);
  assert.deepEqual(unlockedBy(ch01, 'hypotheses', null), []);
});

test('an anecdote without at is unlocked by history', () => {
  const chapter = { id: 'ch99', anecdotes: [{ id: 'plain' }] };
  assert.deepEqual(unlockedBy(chapter, 'history', null), ['ch99/plain']);
  assert.equal(pageId(chapter.id, chapter.anecdotes[0]), 'ch99/plain');
});

test('createNotebook unlocks only new ids, in order', () => {
  const notebook = createNotebook();
  assert.deepEqual(notebook.unlock(['a', 'b']), ['a', 'b']);
  assert.deepEqual(notebook.unlock(['b', 'c']), ['c']);
  assert.deepEqual(notebook.data().found, ['a', 'b', 'c']);
});

test('createNotebook tracks new pages until markSeen', () => {
  const notebook = createNotebook();
  notebook.unlock(['a']);
  assert.equal(notebook.hasNew(), true);
  notebook.markSeen();
  assert.equal(notebook.hasNew(), false);
  notebook.unlock(['d']);
  assert.equal(notebook.hasNew(), true);
});

test('createNotebook restores saved state and returns copies', () => {
  const notebook = createNotebook({ found: ['x'], seen: ['x'] });
  assert.equal(notebook.has('x'), true);
  assert.equal(notebook.hasNew(), false);
  notebook.data().found.push('y');
  assert.deepEqual(notebook.data().found, ['x']);
});

test('pages lists every anecdote with its found flag and step', () => {
  const notebook = createNotebook({ found: ['ch01/infinity'], seen: [] });
  const entries = pages(ch01, notebook);
  assert.equal(entries.length, 8);
  assert.deepEqual(entries.map((entry) => entry.found), [false, false, true, false, false, false, false, false]);
  assert.deepEqual(entries.map((entry) => entry.step), [1, 2, 2, 2, 2, 3, 3, 3]);
});

test('knownNotebook keeps each known page once and drops the rest', () => {
  const crafted = Array.from({ length: 10000 }, (_, i) => `ch01/fake-${i}`);
  const saved = {
    found: ['ch01/infinity', 'ch01/infinity', 'ch99/beckmann', ...crafted, 'ch01/beckmann'],
    seen: [...crafted, 'ch01/infinity'],
  };
  assert.deepEqual(knownNotebook(saved, [ch01]), {
    found: ['ch01/infinity', 'ch01/beckmann'],
    seen: ['ch01/infinity'],
  });
});
