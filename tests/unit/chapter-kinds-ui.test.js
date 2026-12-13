import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const kinds = readFileSync(new URL('../../src/ui/chapter-kinds.js', import.meta.url), 'utf8');
const screen = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
const aid = readFileSync(new URL('../../src/ui/aid-view.js', import.meta.url), 'utf8');

test('chapter-kinds maps the radiation engine to its run and explore screens', () => {
  assert.ok(kinds.includes('radiation: Object.freeze({ createRun, createExplore, createPredict: createAxisPredict, markText: radiationMark })'));
  assert.ok(kinds.includes('export function uiFor(chapter)'));
  assert.ok(kinds.includes('RangeError'));
});

test('chapter-screen picks its screens and total by chapter engine', () => {
  assert.ok(!screen.includes("from './chapter-run.js'"));
  assert.ok(!screen.includes('temperatures.length'));
  assert.ok(screen.includes('uiFor(chapter)'));
});

test('aid-view reads points through the chapter engine', () => {
  assert.ok(!aid.includes('ch01.js'));
});
