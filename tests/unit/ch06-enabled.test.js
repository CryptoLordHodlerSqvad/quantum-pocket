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

describe('chapter 6 is enabled', () => {
  test('the real index has ch06 playable after ch04', () => {
    const registry = readRegistry(readJson('data/chapters/index.json'));
    const ids = registry.map((entry) => entry.id);
    assert.ok(ids.indexOf('ch06') > ids.indexOf('ch04'));
    assert.equal(registry[ids.indexOf('ch06')].coming, false);
  });

  test('ch06 uses the compton engine and its kind resolves', () => {
    const chapter = readJson('data/chapters/ch06.json');
    assert.equal(chapter.engine, 'compton');
    assert.equal(typeof kindOf(chapter), 'object');
  });

  test('the chapter kinds register the compton screens', () => {
    const kinds = readText('src/ui/chapter-kinds.js');
    assert.ok(kinds.includes('compton: Object.freeze({ createRun: createScanRun, createExplore: createComptonExplore, createPredict: createPeakPredict, markText: lineMark })'));
  });

  test('screenState carries the chapter 6 run fields right after the verdict', () => {
    const result = screenState({
      chapter: { id: 'ch06' },
      stage: 'nature',
      hypothesis: null,
      prediction: null,
      tried: [],
      total: 3,
      run: { state: () => ({ points: 41, paused: false, measured: [], verdict: null, readings: 41, angle: 135, peak: 75 }) },
      explore: { state: () => ({}) },
      bench: { state: () => ({}) },
      aid: { state: () => ({}) },
      notes: { state: () => ({}) },
      idle: { state: () => false },
    });
    const keys = Object.keys(result);
    const at = keys.indexOf('verdict');
    assert.deepEqual(keys.slice(at + 1, at + 4), ['readings', 'angle', 'peak']);
    assert.equal(result.readings, 41);
    assert.equal(result.angle, 135);
    assert.equal(result.peak, 75);
  });
});
