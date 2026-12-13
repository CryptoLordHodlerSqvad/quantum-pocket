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

describe('chapter 7 is enabled', () => {
  test('the real index has ch07 playable after ch06 and last', () => {
    const registry = readRegistry(readJson('data/chapters/index.json'));
    const ids = registry.map((entry) => entry.id);
    assert.equal(ids.at(-1), 'ch07');
    assert.ok(ids.indexOf('ch07') > ids.indexOf('ch06'));
    assert.equal(registry[ids.indexOf('ch07')].coming, false);
  });

  test('ch07 uses the waves engine and its kind resolves', () => {
    const chapter = readJson('data/chapters/ch07.json');
    assert.equal(chapter.engine, 'waves');
    assert.equal(typeof kindOf(chapter), 'object');
  });

  test('the chapter kinds register the waves screens', () => {
    const kinds = readText('src/ui/chapter-kinds.js');
    assert.ok(kinds.includes('waves: Object.freeze({ createRun: createCollectorRun, createExplore: createSlitExplore, createPredict: createValuePredict, markText: lineMark })'));
  });

  test('screenState carries the chapter 7 run fields right after the verdict', () => {
    const result = screenState({
      chapter: { id: 'ch07' },
      stage: 'nature',
      hypothesis: null,
      prediction: null,
      tried: [],
      total: 3,
      run: { state: () => ({ points: 87, paused: false, measured: [], verdict: null, readings: 87, voltage: 44, wonder: 48, peak: 55 }) },
      explore: { state: () => ({}) },
      bench: { state: () => ({}) },
      aid: { state: () => ({}) },
      notes: { state: () => ({}) },
      idle: { state: () => false },
    });
    const keys = Object.keys(result);
    const at = keys.indexOf('verdict');
    assert.deepEqual(keys.slice(at + 1, at + 5), ['readings', 'voltage', 'wonder', 'peak']);
    assert.equal(result.readings, 87);
    assert.equal(result.voltage, 44);
    assert.equal(result.wonder, 48);
    assert.equal(result.peak, 55);
  });
});
