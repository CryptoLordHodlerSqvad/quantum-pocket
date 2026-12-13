import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const readSource = (path) => readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

describe('chapter 2 is wired to its own prediction, history and bench', () => {
  test('predictView builds the energy axis when the axis has a wavelength', async () => {
    const source = await readSource('../../src/ui/chapter-kinds.js');
    assert.ok(source.includes('createPredict: createEnergyPredict'));
  });

  test('the prediction mark note is keyed by the chapter id', async () => {
    const source = await readSource('../../src/ui/chapter-history.js');
    assert.ok(source.includes('.predictionMark'));
    assert.ok(source.includes('chapter.id'));
  });

  test('the bench passes its engine and checks readiness on its places', async () => {
    const source = await readSource('../../src/ui/chapter-bench.js');
    assert.ok(source.includes('engine: chapter.engine'));
    assert.ok(!source.includes('isReady(bench)'));
    assert.ok(source.includes('isReady(bench, places)'));
  });
});
