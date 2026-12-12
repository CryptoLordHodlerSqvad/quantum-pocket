import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { screenState } from '../../src/ui/chapter-state.js';

test('the legend has no extra cross and the electron count does not wrap', () => {
  const css = readFileSync('css/photo.css', 'utf8');
  assert.equal(css.includes('.legend-miss::before'), false);
  assert.match(css, /\.light-count \{[^}]*white-space: nowrap/);
});

test('the prediction prompt uses the chapter prompt when it has one', () => {
  const views = readFileSync('src/ui/chapter-views.js', 'utf8');
  assert.ok(views.includes("chapter.prediction.prompt ?? 'chapter.predict'"));
});

test('screenState carries the light and the electron count of a run', () => {
  const result = screenState({
    chapter: { id: 'ch02' },
    stage: 'bench',
    hypothesis: null,
    prediction: null,
    tried: [],
    total: 3,
    run: { state: () => ({ points: 1, paused: false, measured: [], verdict: null, light: 'violet', electrons: 4 }) },
    explore: { state: () => ({}) },
    bench: { state: () => ({}) },
    aid: { state: () => ({}) },
    notes: { state: () => ({}) },
    idle: { state: () => false },
  });
  assert.equal(result.light, 'violet');
  assert.equal(result.electrons, 4);
});
