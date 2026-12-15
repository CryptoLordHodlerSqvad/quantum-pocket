import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch06-compton.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);
const CHAPTER = new URL('../../data/chapters/ch06.json', import.meta.url);

test('scene registry maps the compton engine to the chapter 6 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /compton: comptonBench/);
});

test('chapter 6 bench returns source, sample and detector targets with wrong-instrument variants', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: tube, sample: block, detector: spectrometer \}/);
  assert.match(source, /'sodium-lamp': lamp/);
  assert.match(source, /'glass-prism': prism/);
});

test('chapter 6 cooling pipe stops below the bench frame top', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /new CylinderGeometry\(0\.02, 0\.02, 0\.12, 8\)/);
  assert.match(source, /BEAM_Y \+ 0\.12/);
  assert.doesNotMatch(source, /0\.02, 0\.02, 0\.24/);
});

test('chapter 6 bench hides the wrong-instrument models by default', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /lamp\.visible = false/);
  assert.match(source, /prism\.visible = false/);
});

test('chapter 6 arm is turned 90 degrees from the beam and glass has no depth write', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /rotation\.y = HALF_PI/);
  assert.match(source, /depthWrite = false/);
});

test('chapter 6 bench builds its meshes through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
});

test('every chapter 6 instrument is a bench target or a quoted variant', async () => {
  const [source, chapter] = await Promise.all([readFile(SCENE, 'utf8'), readFile(CHAPTER, 'utf8')]);
  const instruments = JSON.parse(chapter).instruments;
  const right = instruments.filter((item) => item.right).map((item) => item.id);
  assert.deepEqual(right, ['molybdenum-tube', 'graphite-block', 'calcite-spectrometer']);
  const wrong = instruments.filter((item) => !item.right).map((item) => item.id);
  assert.deepEqual(wrong, ['sodium-lamp', 'glass-prism']);
  for (const id of wrong) assert.ok(source.includes(`'${id}'`), `variant ${id} missing`);
});
