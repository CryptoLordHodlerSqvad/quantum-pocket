import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch10-bell.js', import.meta.url);
const LAMP_SCENE = new URL('../../src/render/scenes/ch04-spectrum.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);
const CHAPTER = new URL('../../data/chapters/ch10.json', import.meta.url);

test('scene registry maps the bell engine to the chapter 10 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /bell: bellBench/);
});

test('chapter 10 bench returns source, sample and detector targets', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: cascade, sample: polarizers, detector: detectors \}/);
});

test('chapter 10 bench hides the wrong-instrument models by default', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /lamp\.visible = false/);
  assert.match(source, /mirror\.visible = false/);
  assert.match(source, /plate\.visible = false/);
});

test('chapter 10 variants are keyed by the wrong instrument ids of the chapter data', async () => {
  const source = await readFile(SCENE, 'utf8');
  const chapter = JSON.parse(await readFile(CHAPTER, 'utf8'));
  const wrong = chapter.instruments.filter((instrument) => !instrument.right).map((instrument) => instrument.id);
  assert.deepEqual(wrong.sort(), ['half-silvered-mirror', 'incandescent-lamp', 'photographic-plate']);
  const variants = source.match(/variants: \{[^}]*\}/);
  assert.notEqual(variants, null);
  for (const id of wrong) {
    assert.match(variants[0], new RegExp(`'${id}': `));
  }
});

test('chapter 10 wrong variants reuse the chapter 4 lamp and are built in the scene', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /'incandescent-lamp': lamp/);
  assert.match(source, /'half-silvered-mirror': mirror/);
  assert.match(source, /'photographic-plate': plate/);
  assert.match(source, /import \{ buildLamp \} from '\.\/ch04-spectrum\.js'/);
  const lampSource = await readFile(LAMP_SCENE, 'utf8');
  assert.match(lampSource, /export function buildLamp\(track\)/);
});

test('chapter 10 arms are folded side by side along the rail', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /ARM_Z = 0\.12/);
});

test('chapter 10 bench builds its meshes through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
});

test('chapter 10 bench keeps its meshes within the draw-call budget', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.doesNotMatch(source, /LASER/);
  const stand = source.slice(source.indexOf('function buildStand'));
  const standBody = stand.slice(0, stand.indexOf('function ', 1));
  assert.doesNotMatch(standBody, /BoxGeometry/);
});
