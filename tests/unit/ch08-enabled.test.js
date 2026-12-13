import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readRegistry } from '../../src/chapters/registry.js';
import { kindOf } from '../../src/chapters/kinds.js';
import { screenState } from '../../src/ui/chapter-state.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));
const readText = (rel) => fs.readFileSync(`${ROOT}${rel}`, 'utf8');

describe('chapter 8 is enabled', () => {
  test('the real index has ch08 playable right after ch06', () => {
    const registry = readRegistry(readJson('data/chapters/index.json'));
    const ids = registry.map((entry) => entry.id);
    assert.equal(ids.indexOf('ch08'), ids.indexOf('ch06') + 1);
    assert.equal(registry[ids.indexOf('ch08')].coming, false);
  });

  test('ch08 uses the orbital engine and its kind resolves', () => {
    const chapter = readJson('data/chapters/ch08.json');
    assert.equal(chapter.engine, 'orbital');
    assert.equal(typeof kindOf(chapter), 'object');
  });

  test('the chapter kinds register the orbital screens', () => {
    const kinds = readText('src/ui/chapter-kinds.js');
    assert.ok(kinds.includes('orbital: Object.freeze({ createRun: createOrbitalRun, createExplore: createOrbitalExplore, createPredict: createValuePredict, markText: countMark })'));
  });

  test('the chapter screen passes the orbital names and seed to its explore screen', () => {
    const screen = readText('src/ui/chapter-screen.js');
    assert.ok(screen.includes('createExplore({ doc, t, chapter, colours, onChange, depth, sound, stage3d, visible, names, seed });'));
    assert.ok(screen.split('\n').length <= 199);
  });

  test('main hands the orbital names to the chapter screen', () => {
    const main = readText('src/main.js');
    const start = main.indexOf('createChapterScreen({');
    const end = main.indexOf('})', start);
    assert.ok(main.slice(start, end).split('\n').some((line) => line.trim() === 'names,'));
  });

  test('screenState carries the chapter 8 run fields right after the verdict', () => {
    const result = screenState({
      chapter: { id: 'ch08' },
      stage: 'nature',
      hypothesis: null,
      prediction: null,
      tried: [],
      total: 3,
      run: { state: () => ({ points: 100, paused: false, measured: [], verdict: null, beyond: 70 }) },
      explore: { state: () => ({}) },
      bench: { state: () => ({}) },
      aid: { state: () => ({}) },
      notes: { state: () => ({}) },
      idle: { state: () => false },
    });
    const keys = Object.keys(result);
    const at = keys.indexOf('verdict');
    assert.deepEqual(keys.slice(at + 1, at + 2), ['beyond']);
    assert.equal(result.beyond, 70);
  });
});
