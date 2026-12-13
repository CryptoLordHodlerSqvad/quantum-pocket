import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readRegistry } from '../../src/chapters/registry.js';
import { kindOf } from '../../src/chapters/kinds.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));

describe('chapter 4 is enabled', () => {
  test('the real index has ch04 playable after ch02', () => {
    const registry = readRegistry(readJson('data/chapters/index.json'));
    const ids = registry.map((entry) => entry.id);
    assert.deepEqual(ids.slice(ids.indexOf('ch02')), ['ch02', 'ch04']);
    assert.equal(registry[ids.indexOf('ch04')].coming, false);
  });

  test('ch04 uses the hydrogen engine and its kind resolves', () => {
    const chapter = readJson('data/chapters/ch04.json');
    assert.equal(chapter.engine, 'hydrogen');
    assert.equal(typeof kindOf(chapter), 'object');
  });
});
