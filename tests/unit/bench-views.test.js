import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const readSource = (path) => readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

describe('the bench views are built in their own module', () => {
  test('bench-views.js builds the 3D stage with createBenchStage', async () => {
    const source = await readSource('../../src/ui/bench-views.js');
    assert.ok(source.includes("import { createBenchStage } from './bench-stage.js'"));
  });

  test('chapter-bench.js imports createBenchViews and no longer builds the stage', async () => {
    const source = await readSource('../../src/ui/chapter-bench.js');
    assert.ok(source.includes("import { createBenchViews } from './bench-views.js'"));
    assert.ok(!source.includes('createBenchStage'));
  });

  test('both files stay under the 199-line cap', async () => {
    for (const path of ['../../src/ui/bench-views.js', '../../src/ui/chapter-bench.js']) {
      const lines = (await readSource(path)).split('\n').length;
      assert.ok(lines <= 199, `${path} has ${lines} lines`);
    }
  });
});
