import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const stageJs = await readFile(new URL('src/ui/explore-stage.js', root), 'utf8');

function occurrences(text, needle) {
  return text.split(needle).length - 1;
}

test('the explore stage moves the shared canvas in on show and back on hide', () => {
  assert.equal(occurrences(stageJs, 'prepend(canvas)'), 1);
  assert.equal(occurrences(stageJs, 'append(canvas)'), 1);
});

test('the explore stage disconnects its observer and removes its colour-scheme listener', () => {
  assert.ok(stageJs.includes('disconnect()'));
  assert.ok(stageJs.includes("removeEventListener('change'"));
});

test('the explore stage has no render loop, orbit or tap handling', () => {
  assert.ok(!stageJs.includes('requestAnimationFrame'));
  assert.ok(!stageJs.includes('listenForOrbit'));
  assert.ok(!stageJs.includes('listenForTaps'));
});
