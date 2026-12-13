import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch09-cloud-chamber.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);
const CHAPTER = new URL('../../data/chapters/ch09.json', import.meta.url);

test('scene registry maps the classical engine to the chapter 9 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /classical: cloudChamberBench/);
});

test('chapter 9 bench returns source, sample, detector and accessory targets', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: rays, sample: plate, detector: chamber, accessory: magnet \}/);
});

test('chapter 9 bench hides the wrong-instrument models by default', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /'zinc-sulphide-screen': screen/);
  assert.match(source, /'counter-alone': counter/);
  assert.match(source, /screen\.visible = false/);
  assert.match(source, /counter\.visible = false/);
});

test('chapter 9 wrong instrument ids are quoted as variant keys in the scene', async () => {
  const source = await readFile(SCENE, 'utf8');
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const wrong = chapter.instruments.filter((instrument) => !instrument.right).map((instrument) => instrument.id);
  assert.deepEqual(wrong.sort(), ['counter-alone', 'zinc-sulphide-screen']);
  for (const id of wrong) assert.match(source, new RegExp(`'${id}': `));
});

test('chapter 9 right instrument slots all appear in the targets object', async () => {
  const source = await readFile(SCENE, 'utf8');
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const right = chapter.instruments.filter((instrument) => instrument.right);
  assert.deepEqual(right.map((instrument) => instrument.slot).sort(), ['accessory', 'detector', 'sample', 'source']);
  const targets = source.match(/targets: \{[^}]*\}/);
  assert.notEqual(targets, null);
  for (const { slot } of right) assert.match(targets[0], new RegExp(`\\b${slot}:`));
});

test('chapter 9 chamber uses a torus coil and a transparent glass', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /TorusGeometry/);
  assert.match(source, /depthWrite = false/);
});

test('chapter 9 bench builds its meshes through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
});
