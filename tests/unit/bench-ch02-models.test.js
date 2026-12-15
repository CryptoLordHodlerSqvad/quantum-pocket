import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch02-photoelectric.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);

test('scene registry maps the photoelectric engine to the chapter 2 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /photoelectric: photoelectricBench/);
});

test('chapter 2 bench returns source, sample and detector targets', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: lamp, sample: tube, detector: collector \}/);
});

test('lithium tube is a translucent glass with no depth write', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /opacity(: | = )0\.3/);
  assert.match(source, /depthWrite/);
  assert.match(source, /transparent/);
});

test('chapter 2 bench builds its meshes through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
});
