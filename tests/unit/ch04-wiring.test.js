import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { screenState } from '../../src/ui/chapter-state.js';

test('the chapter kinds register the hydrogen screens', () => {
  const kinds = readFileSync('src/ui/chapter-kinds.js', 'utf8');
  assert.ok(kinds.includes('hydrogen: Object.freeze({ createRun: createSpectrumRun, createExplore: createLevelsExplore, createPredict: createLinePredict, markText: lineMark })'));
});

test('the chapter screen passes the visible range to the explore and run screens', () => {
  const screen = readFileSync('src/ui/chapter-screen.js', 'utf8');
  assert.match(screen, /createExplore\(\{[^}]*visible/);
  assert.match(screen, /createRun\(\{[^}]*visible/);
  assert.ok(screen.split('\n').length <= 200);
});

test('screenState carries the chapter 4 run fields right after the verdict', () => {
  const result = screenState({
    chapter: { id: 'ch04' },
    stage: 'nature',
    hypothesis: null,
    prediction: null,
    tried: [],
    total: 3,
    run: { state: () => ({ points: 5, paused: false, measured: [], verdict: null, photons: 5, lines: [3, 4], line: 4, drawing: 'orbits' }) },
    explore: { state: () => ({}) },
    bench: { state: () => ({}) },
    aid: { state: () => ({}) },
    notes: { state: () => ({}) },
    idle: { state: () => false },
  });
  const keys = Object.keys(result);
  const at = keys.indexOf('verdict');
  assert.deepEqual(keys.slice(at + 1, at + 5), ['photons', 'lines', 'line', 'drawing']);
  assert.equal(result.photons, 5);
  assert.deepEqual(result.lines, [3, 4]);
  assert.equal(result.line, 4);
  assert.equal(result.drawing, 'orbits');
});
