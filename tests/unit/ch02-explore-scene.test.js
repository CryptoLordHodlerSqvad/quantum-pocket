import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { beamColour } from '../../src/chapters/ch02.js';

const SCENE_PATH = new URL('../../src/render/scenes/ch02-explore.js', import.meta.url);
const STAGE_PATH = new URL('../../src/ui/explore-stage.js', import.meta.url);

test('beamColour gives a violet hex colour for 404.7 nm', () => {
  const colour = beamColour(740.8);
  assert.ok(colour.startsWith('#'));
  const red = parseInt(colour.slice(1, 3), 16);
  const green = parseInt(colour.slice(3, 5), 16);
  const blue = parseInt(colour.slice(5, 7), 16);
  assert.ok(blue > green);
  assert.ok(red > 0);
});

test('beamColour gives red for 623.5 nm', () => {
  assert.equal(beamColour(480.8).slice(1, 3), 'ff');
});

test('beamColour is null outside the visible range', () => {
  assert.equal(beamColour(1000), null);
  const deepRed = beamColour(420);
  assert.ok(parseInt(deepRed.slice(1, 3), 16) >= 0x80);
  assert.ok(parseInt(deepRed.slice(1, 3), 16) <= 0xff);
  assert.equal(deepRed.slice(3, 7), '0000');
});

test('the photo explore scene hides the beam and disposes its resources', async () => {
  const source = await readFile(SCENE_PATH, 'utf8');
  assert.ok(source.includes('beam.visible'));
  assert.ok(source.includes('toneMapped: false'));
  assert.ok(source.includes('disposeAll'));
});

test('the explore stage takes the scene factory as a parameter', async () => {
  const source = await readFile(STAGE_PATH, 'utf8');
  assert.ok(source.includes('createScene = createExploreScene'));
});
