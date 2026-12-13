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

describe('chapter 10 is enabled', () => {
  test('the real index has ch10 playable after ch07', () => {
    const registry = readRegistry(readJson('data/chapters/index.json'));
    const ids = registry.map((entry) => entry.id);
    assert.ok(ids.indexOf('ch10') > ids.indexOf('ch07'));
    assert.equal(registry[ids.indexOf('ch10')].coming, false);
  });

  test('ch10 uses the bell engine and its kind resolves', () => {
    const chapter = readJson('data/chapters/ch10.json');
    assert.equal(chapter.engine, 'bell');
    assert.equal(typeof kindOf(chapter), 'object');
  });

  test('the chapter kinds register the bell screens', () => {
    const kinds = readText('src/ui/chapter-kinds.js');
    assert.ok(kinds.includes('bell: Object.freeze({ createRun: createPairRun, createExplore: createBellExplore, createPredict: createValuePredict, markText: lineMark })'));
  });

  test('screenState carries the chapter 10 run fields right after the verdict', () => {
    const result = screenState({
      chapter: { id: 'ch10' },
      stage: 'nature',
      hypothesis: null,
      prediction: null,
      tried: [],
      total: 2048,
      run: {
        state: () => ({
          points: 512,
          paused: false,
          measured: [2.7],
          verdict: null,
          pairs: 512,
          estimate: { S: 2.8, error: 0.1 },
          shares: { left: 0.5, right: 0.49 },
          cracked: 64,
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
    assert.deepEqual(keys.slice(at + 1, at + 5), ['pairs', 'estimate', 'shares', 'cracked']);
    assert.equal(result.pairs, 512);
    assert.deepEqual(result.estimate, { S: 2.8, error: 0.1 });
    assert.deepEqual(result.shares, { left: 0.5, right: 0.49 });
    assert.equal(result.cracked, 64);
  });
});
