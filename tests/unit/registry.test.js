import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readRegistry, loadRegistry, mergeDictionaries } from '../../src/chapters/registry.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));

const realIndex = () => readJson('data/chapters/index.json');

function fakeFetch(files) {
  const requests = [];
  const fetchFn = async (url) => {
    const key = String(url).split('/').slice(-2).join('/');
    requests.push(key);
    if (!Object.hasOwn(files, key)) return { ok: false, status: 404 };
    return { ok: true, status: 200, json: async () => structuredClone(files[key]) };
  };
  return { fetchFn, requests };
}

function realFiles() {
  return {
    'chapters/index.json': realIndex(),
    'chapters/ch01.json': readJson('data/chapters/ch01.json'),
    'i18n/ch01.it.json': readJson('i18n/ch01.it.json'),
    'i18n/ch01.en.json': readJson('i18n/ch01.en.json'),
  };
}

describe('readRegistry', () => {
  test('the real index gives ch01 playable and ch02 coming', () => {
    assert.deepEqual(readRegistry(realIndex()), [
      { id: 'ch01', coming: false },
      { id: 'ch02', coming: true },
    ]);
  });

  test('malformed registries are refused with a registry message', () => {
    const bad = [
      null,
      {},
      { chapters: [{ id: 'x1' }] },
      { chapters: [{ id: 'ch01', coming: 'yes' }] },
      { chapters: [{ id: 'ch01' }, { id: 'ch01' }] },
      { chapters: [{ id: 'ch01', coming: true }] },
    ];
    for (const index of bad) {
      assert.throws(() => readRegistry(index), /invalid chapter registry/);
    }
  });
});

describe('loadRegistry', () => {
  test('playable chapters load in order and coming ones make no request', async () => {
    const { fetchFn, requests } = fakeFetch(realFiles());
    const registry = await loadRegistry(fetchFn);
    assert.equal(registry.length, 2);
    assert.equal(registry[0].id, 'ch01');
    assert.equal(registry[0].coming, false);
    assert.equal(registry[0].chapter.id, 'ch01');
    assert.equal(typeof registry[0].dictionaries.it['ch01.title'], 'string');
    assert.deepEqual(registry[1], { id: 'ch02', coming: true });
    assert.ok(requests.every((key) => !key.includes('ch02')));
  });

  test('a 404 on the index rejects', async () => {
    const { fetchFn } = fakeFetch({});
    await assert.rejects(loadRegistry(fetchFn), /404/);
  });
});

describe('mergeDictionaries', () => {
  test('keeps the ui keys and adds the chapter keys in both languages', async () => {
    const { fetchFn } = fakeFetch(realFiles());
    const registry = await loadRegistry(fetchFn);
    const merged = mergeDictionaries({ it: { a: 'A' }, en: { a: 'A' } }, registry);
    assert.equal(merged.it.a, 'A');
    assert.equal(merged.en.a, 'A');
    assert.equal(typeof merged.it['ch01.title'], 'string');
    assert.equal(typeof merged.en['ch01.title'], 'string');
  });
});

describe('chapter files on disk', () => {
  test('every playable index entry has its data and i18n files', () => {
    for (const { id, coming } of readRegistry(realIndex())) {
      if (coming) continue;
      assert.ok(fs.existsSync(`${ROOT}data/chapters/${id}.json`), id);
      assert.ok(fs.existsSync(`${ROOT}i18n/${id}.it.json`), id);
      assert.ok(fs.existsSync(`${ROOT}i18n/${id}.en.json`), id);
    }
  });
});
