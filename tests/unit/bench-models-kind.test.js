import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const benchScene = await readFile(new URL('src/render/bench-scene.js', root), 'utf8');
const chapterBench = await readFile(new URL('src/ui/chapter-bench.js', root), 'utf8');
const sceneIndex = await readFile(new URL('src/render/scenes/index.js', root), 'utf8');
const blackbody = await readFile(new URL('src/render/scenes/ch01-blackbody.js', root), 'utf8');

describe('bench models by engine', () => {
  test('the radiation engine maps to the blackbody bench', () => {
    assert.ok(sceneIndex.includes('radiation: blackbodyBench'));
    assert.ok(sceneIndex.includes('RangeError'));
  });

  test('the blackbody bench exports its builder and targets', () => {
    assert.ok(blackbody.includes('export function blackbodyBench'));
    assert.ok(blackbody.includes('targets: { source: cavity, detector }'));
  });

  test('bench scene builds its models from the injected list', () => {
    assert.ok(benchScene.includes('models(tracker.track)'));
    assert.ok(!benchScene.includes('buildCavity('));
  });

  test('chapter bench passes the chapter engine to the stage', () => {
    assert.ok(chapterBench.includes('engine: chapter.engine'));
  });
});
