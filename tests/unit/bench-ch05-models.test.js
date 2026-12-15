import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch05-stern-gerlach.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);
const CHAPTER = new URL('../../data/chapters/ch05.json', import.meta.url);

test('scene registry maps the stern-gerlach engine to the chapter 5 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /'stern-gerlach': sternGerlachBench/);
});

test('chapter 5 bench returns source, sample and detector targets', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: oven, sample: knife, detector: plate \}/);
});

test('chapter 5 bench hides the wrong-instrument models by default', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /flat\.visible = false/);
  assert.match(source, /zinc\.visible = false/);
});

test('chapter 5 variants are keyed by the wrong instrument ids of the chapter data', async () => {
  const source = await readFile(SCENE, 'utf8');
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const wrong = chapter.instruments.filter((instrument) => !instrument.right).map((instrument) => instrument.id);
  assert.deepEqual(wrong.sort(), ['flat-pole-magnet', 'zinc-sulphide-screen']);
  assert.match(source, /'flat-pole-magnet': flat/);
  assert.match(source, /'zinc-sulphide-screen': zinc/);
});

test('chapter 5 target places are the slots of the right instruments', async () => {
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const slots = chapter.instruments.filter((instrument) => instrument.right).map((instrument) => instrument.slot);
  assert.deepEqual(slots.sort(), ['detector', 'sample', 'source']);
});

test('glass is translucent with no depth write', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /depthWrite = false/);
  assert.match(source, /transparent = true/);
});

test('chapter 5 bench builds its meshes through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
});
