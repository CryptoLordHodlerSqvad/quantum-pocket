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

describe('chapter 11 is enabled', () => {
  test('the real index has ch11 playable and last, after ch08', () => {
    const registry = readRegistry(readJson('data/chapters/index.json'));
    const ids = registry.map((entry) => entry.id);
    assert.equal(ids.at(-1), 'ch11');
    assert.equal(ids.indexOf('ch11'), ids.indexOf('ch08') + 1);
    assert.equal(registry[ids.indexOf('ch11')].coming, false);
  });

  test('ch11 uses the interferometer engine and its kind resolves', () => {
    const chapter = readJson('data/chapters/ch11.json');
    assert.equal(chapter.engine, 'interferometer');
    assert.equal(typeof kindOf(chapter), 'object');
  });

  test('the chapter kinds register the interferometer screens', () => {
    const kinds = readText('src/ui/chapter-kinds.js');
    assert.ok(kinds.includes('interferometer: Object.freeze({ createRun: createPhotonRun, createExplore: createInterferometerExplore, createPredict: createValuePredict, markText: lineMark })'));
  });

  test('screenState carries the chapter 11 run fields right after the verdict', () => {
    const result = screenState({
      chapter: { id: 'ch11' },
      stage: 'nature',
      hypothesis: null,
      prediction: null,
      tried: [],
      total: 1920,
      run: {
        state: () => ({
          points: 640,
          paused: false,
          measured: [21, 30],
          verdict: null,
          photons: 640,
          totals: { d1: 412, d2: 228 },
          estimate: { V: 0.71, error: 0.04 },
          electrons: null,
        }),
      },
      explore: { state: () => ({}) },
      bench: { state: () => ({}) },
      aid: { state: () => ({}) },
      notes: { state: () => ({}) },
      idle: { state: () => false },
    });
    const keys = Object.keys(result);
    const at = keys.indexOf('verdict');
    assert.deepEqual(keys.slice(at + 1, at + 5), ['photons', 'totals', 'estimate', 'electrons']);
    assert.deepEqual(result.totals, { d1: 412, d2: 228 });
    assert.deepEqual(result.estimate, { V: 0.71, error: 0.04 });
    assert.equal(result.electrons, null);
  });
});
