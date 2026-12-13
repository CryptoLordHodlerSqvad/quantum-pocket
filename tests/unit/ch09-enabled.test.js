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

describe('chapter 9 is enabled', () => {
  test('the real index has ch09 playable after ch07 and last', () => {
    const registry = readRegistry(readJson('data/chapters/index.json'));
    const ids = registry.map((entry) => entry.id);
    assert.equal(ids.at(-1), 'ch09');
    assert.ok(ids.indexOf('ch09') > ids.indexOf('ch07'));
    assert.equal(registry[ids.indexOf('ch09')].coming, false);
  });

  test('ch09 uses the classical engine and its kind resolves', () => {
    const chapter = readJson('data/chapters/ch09.json');
    assert.equal(chapter.engine, 'classical');
    assert.equal(typeof kindOf(chapter), 'object');
  });

  test('the chapter kinds register the classical screens', () => {
    const kinds = readText('src/ui/chapter-kinds.js');
    assert.ok(kinds.includes('classical: Object.freeze({ createRun: createTrackRun, createExplore: createTrackExplore, createPredict: createTrackPredict, markText: lineMark })'));
  });

  test('screenState carries the chapter 9 run fields right after the verdict', () => {
    const result = screenState({
      chapter: { id: 'ch09' },
      stage: 'nature',
      hypothesis: null,
      prediction: null,
      tried: [],
      total: 3,
      run: { state: () => ({ points: 3, paused: false, measured: [14, 5, 5], verdict: null, photo: true, readings: ['below', 'above', 'length'], drops: 78 }) },
      explore: { state: () => ({}) },
      bench: { state: () => ({}) },
      aid: { state: () => ({}) },
      notes: { state: () => ({}) },
      idle: { state: () => false },
    });
    const keys = Object.keys(result);
    const at = keys.indexOf('verdict');
    assert.deepEqual(keys.slice(at + 1, at + 4), ['photo', 'readings', 'drops']);
    assert.equal(result.photo, true);
    assert.deepEqual(result.readings, ['below', 'above', 'length']);
    assert.equal(result.drops, 78);
  });
});
