import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch04-spectrum.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);

test('scene registry maps the hydrogen engine to the chapter 4 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /hydrogen: spectrumBench/);
});

test('chapter 4 bench returns source, sample and detector targets with wrong-instrument variants', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: tube, sample: grating, detector: camera \}/);
  assert.match(source, /'incandescent-lamp': lamp/);
  assert.match(source, /'simple-lens': lens/);
});

test('chapter 4 bench hides the wrong-instrument models by default', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /lamp\.visible = false/);
  assert.match(source, /lens\.visible = false/);
});

test('glass and lens are translucent with no depth write', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /depthWrite = false/);
  assert.match(source, /transparent = true/);
});

test('chapter 4 bench builds its meshes through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /part\(/);
});
