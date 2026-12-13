import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const views = readFileSync(new URL('../../src/ui/chapter-views.js', import.meta.url), 'utf8');
const screen = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
const kinds = readFileSync(new URL('../../src/ui/chapter-kinds.js', import.meta.url), 'utf8');

test('predictView takes its axis widget from the chapter kind, not the axis shape', () => {
  const body = views.slice(views.indexOf('export function predictView'));
  assert.ok(body.includes('context.createPredict('));
  assert.ok(!body.includes('axis.wavelength'));
});

test('chapter-screen takes createPredict from uiFor and passes it in the context', () => {
  assert.match(screen, /const \{[^}]*createPredict[^}]*\} = uiFor\(chapter\)/);
  assert.ok(screen.split('\n').some((line) => line.includes('const context =') && line.includes('createPredict')));
});

test('every chapter kind registers a createPredict', () => {
  const entries = kinds.split('\n').filter((line) => /^\s+\w+: Object\.freeze\(/.test(line));
  assert.ok(entries.length > 0);
  for (const entry of entries) assert.ok(entry.includes('createPredict:'), entry);
});
