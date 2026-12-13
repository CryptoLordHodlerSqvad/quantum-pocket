import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readRegistry } from '../../src/chapters/registry.js';
import { kindOf } from '../../src/chapters/kinds.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));

describe('chapter 5 is enabled', () => {
  test('the real index has ch05 playable right after ch04', () => {
    const registry = readRegistry(readJson('data/chapters/index.json'));
    const ids = registry.map((entry) => entry.id);
    assert.equal(ids.indexOf('ch05'), ids.indexOf('ch04') + 1);
    assert.equal(registry[ids.indexOf('ch05')].coming, false);
  });

  test('ch05 uses the stern-gerlach engine and its kind resolves', () => {
    const chapter = readJson('data/chapters/ch05.json');
    assert.equal(chapter.engine, 'stern-gerlach');
    assert.equal(typeof kindOf(chapter), 'object');
  });
});
