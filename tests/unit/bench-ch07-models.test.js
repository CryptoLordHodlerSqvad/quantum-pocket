import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch07-diffraction.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);
const CHAPTER = new URL('../../data/chapters/ch07.json', import.meta.url);

test('scene registry maps the waves engine to the chapter 7 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /waves: diffractionBench/);
});

test('chapter 7 bench returns source, sample and detector targets', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: gun, sample: crystal, detector: collector \}/);
});

test('chapter 7 bench hides the wrong-instrument models by default', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /polycrystal\.visible = false/);
  assert.match(source, /screen\.visible = false/);
});

test('chapter 7 variants are keyed by the wrong instrument ids of the chapter data', async () => {
  const source = await readFile(SCENE, 'utf8');
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const wrong = chapter.instruments.filter((instrument) => !instrument.right).map((instrument) => instrument.id);
  assert.deepEqual(wrong.sort(), ['fluorescent-screen', 'polycrystal']);
  const variants = source.match(/variants: \{[^}]*\}/);
  assert.notEqual(variants, null);
  assert.match(variants[0], /\bpolycrystal\b/);
  assert.match(variants[0], /'fluorescent-screen': screen/);
});

test('chapter 7 target places are the slots of the right instruments', async () => {
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const right = chapter.instruments.filter((instrument) => instrument.right);
  assert.deepEqual(right.map((instrument) => instrument.id).sort(), ['electron-gun', 'faraday-collector', 'nickel-crystal']);
  assert.deepEqual(right.map((instrument) => instrument.slot).sort(), ['detector', 'sample', 'source']);
});

test('chapter 7 arm is turned back towards the gun by the collector angle', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /COLLECTOR_TURN = \(50 \* Math\.PI\) \/ 180/);
  assert.match(source, /rotation\.y = -\(Math\.PI - COLLECTOR_TURN\)/);
});

test('chapter 7 bench builds its meshes through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
});
