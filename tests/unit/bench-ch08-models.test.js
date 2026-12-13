import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const SCENE = new URL('../../src/render/scenes/ch08-orbitals.js', import.meta.url);
const INDEX = new URL('../../src/render/scenes/index.js', import.meta.url);
const CHAPTER = new URL('../../data/chapters/ch08.json', import.meta.url);

test('scene registry maps the orbital engine to the chapter 8 bench', async () => {
  const source = await readFile(INDEX, 'utf8');
  assert.match(source, /orbital: orbitalBench/);
});

test('chapter 8 bench returns source and detector targets with wrong-instrument variants', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /targets: \{ source: cell, detector \}/);
  assert.match(source, /'one-atom': trap/);
  assert.match(source, /'tracking-camera': camera/);
});

test('chapter 8 wrong-instrument models are hidden by default', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /trap\.visible = false/);
  assert.match(source, /camera\.visible = false/);
});

test('chapter 8 glass has no depth write and meshes go through part()', async () => {
  const source = await readFile(SCENE, 'utf8');
  assert.match(source, /depthWrite = false/);
  assert.match(source, /part\(/);
});

test('chapter 8 cell lists the nine atom positions', async () => {
  const source = await readFile(SCENE, 'utf8');
  const atoms = [
    [-0.2, 0.36, 0.05],
    [-0.12, 0.25, -0.09],
    [-0.03, 0.34, -0.02],
    [0.05, 0.24, 0.08],
    [0.12, 0.37, -0.07],
    [0.2, 0.28, 0.03],
    [-0.18, 0.28, 0.1],
    [0, 0.3, 0.12],
    [0.17, 0.33, -0.12],
  ];
  assert.equal(atoms.length, 9);
  for (const position of atoms) {
    assert.ok(source.includes(`[${position.join(', ')}]`), `atom ${position} missing`);
  }
});

test('every wrong chapter 8 instrument is quoted as a variant', async () => {
  const [source, chapter] = await Promise.all([readFile(SCENE, 'utf8'), readFile(CHAPTER, 'utf8')]);
  const wrong = JSON.parse(chapter).instruments.filter((item) => !item.right).map((item) => item.id);
  assert.deepEqual(wrong, ['one-atom', 'tracking-camera']);
  for (const id of wrong) assert.ok(source.includes(`'${id}'`), `variant ${id} missing`);
});
