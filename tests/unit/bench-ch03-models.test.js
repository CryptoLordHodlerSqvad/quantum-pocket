import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch03-scattering.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);

test('scene registry maps the scattering engine to the chapter 3 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /scattering: scatteringBench/);
});

test('chapter 3 bench exports scatteringBench', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /export function scatteringBench\(/);
});

test('chapter 3 bench returns source, sample, detector and accessory targets', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source, sample: foil, detector: screen, accessory: flask \}/);
});

test('chapter 3 bench builds its meshes through part() with the gold foil colour', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
  assert.match(source, /GOLD/);
});

test('chapter 3 bench takes its materials from part(), not inline', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.doesNotMatch(source, /Material\(\{/);
});
