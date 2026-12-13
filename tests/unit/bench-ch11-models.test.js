import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch11-mach-zehnder.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);
const CHAPTER = new URL('../../data/chapters/ch11.json', import.meta.url);

test('scene registry maps the interferometer engine to the chapter 11 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /interferometer: machZehnderBench/);
});

test('chapter 11 bench returns source, sample and detector targets', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: cascade, sample: interferometer, detector: counters \}/);
});

test('chapter 11 bench hides the wrong-instrument models by default', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /flame\.visible = false/);
  assert.match(source, /plate\.visible = false/);
});

test('chapter 11 variants are keyed by the wrong instrument ids of the chapter data', async () => {
  const source = await readFile(SCENE, 'utf8');
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const wrong = chapter.instruments.filter((instrument) => !instrument.right).map((instrument) => instrument.id);
  assert.deepEqual(wrong.sort(), ['attenuated-lamp', 'plate']);
  const variants = source.match(/variants: \{[^}]*\}/);
  assert.notEqual(variants, null);
  assert.match(variants[0], /'attenuated-lamp': flame/);
  assert.match(variants[0], /\bplate\b/);
});

test('chapter 11 target places are the slots of the right instruments', async () => {
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const right = chapter.instruments.filter((instrument) => instrument.right);
  assert.deepEqual(right.map((instrument) => instrument.id).sort(), ['cascade', 'mach-zehnder', 'two-counters']);
  assert.deepEqual(right.map((instrument) => instrument.slot).sort(), ['detector', 'sample', 'source']);
});

test('chapter 11 geometry uses the arm offset and the 45 degree turn of the optics', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /ARM_Z = 0\.12/);
  assert.match(source, /QUARTER_TURN = Math\.PI \/ 4/);
});

test('chapter 11 bench builds its meshes through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
});

test('chapter 11 bench keeps its meshes within the draw-call budget', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.doesNotMatch(source, /LASER/);
  assert.doesNotMatch(source, /DISPLAY/);
  const stand = source.slice(source.indexOf('function buildStand'), source.indexOf('function ', source.indexOf('function buildStand') + 1));
  assert.doesNotMatch(stand, /BoxGeometry/);
});
