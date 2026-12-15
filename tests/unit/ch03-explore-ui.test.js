import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('chapter-kinds registers the scattering screens', async () => {
  const source = await read('src/ui/chapter-kinds.js');
  assert.ok(
    source.includes(
      'scattering: Object.freeze({ createRun: createScatterRun, createExplore: createScatterExplore, createPredict: createScatterPredict, markText: scatterMark })',
    ),
  );
});

test('ch03 explore is 2D and reads the flashes model', async () => {
  const source = await read('src/ui/ch03-explore.js');
  assert.match(source, /export function createScatterExplore\b/);
  for (const needle of [
    'challengesDone(',
    'relativeFlashes(',
    "'explore-energy'",
    "'explore-angle'",
    "'ch03.explore.value'",
  ]) {
    assert.ok(source.includes(needle), `missing ${needle}`);
  }
  assert.ok(!source.includes('stage3d'));
  assert.ok(!source.includes('three'));
});

test('scatter.css lets the metal buttons wrap in rows of three', async () => {
  const css = await read('css/scatter.css');
  assert.ok(css.includes('#explore-metals.ch03-metals button { flex: 1 1 auto; }'));
});
