import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const explore = readFileSync(new URL('../../src/ui/chapter-explore.js', import.meta.url), 'utf8');
const screen = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
const viewBody = explore.slice(explore.indexOf('function view()'));

test('explore imports the stage and the strip modules', () => {
  assert.match(explore, /from '\.\/explore-stage\.js'/);
  assert.match(explore, /from '\.\/explore-strip\.js'/);
});

test('explore exposes leave() that hides the stage', () => {
  assert.match(explore, /leave[:(]/);
  assert.ok(explore.includes('stage?.hide()'));
});

test('explore view places the box before the strip and the strip before the controls', () => {
  const box = viewBody.indexOf('explore-box');
  const strip = viewBody.indexOf('strip.element');
  const controls = viewBody.indexOf('controlRow(');
  assert.ok(box !== -1 && strip !== -1 && controls !== -1);
  assert.ok(box < strip);
  assert.ok(strip < controls);
});

test('chapter screen leaves the explore stage on render and close', () => {
  const calls = screen.split('explore.leave()').length - 1;
  assert.ok(calls >= 2);
  assert.match(screen, /createExplore\(\{[^}]*stage3d/);
});

test('explore reads the measured temperature limit from chapter data', () => {
  assert.ok(explore.includes('explore.measured.tmax'));
});
