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
    'chapters/ch02.json': readJson('data/chapters/ch02.json'),
    'i18n/ch02.it.json': readJson('i18n/ch02.it.json'),
    'i18n/ch02.en.json': readJson('i18n/ch02.en.json'),
    'chapters/ch03.json': readJson('data/chapters/ch03.json'),
    'i18n/ch03.it.json': readJson('i18n/ch03.it.json'),
    'i18n/ch03.en.json': readJson('i18n/ch03.en.json'),
    'chapters/ch04.json': readJson('data/chapters/ch04.json'),
    'i18n/ch04.it.json': readJson('i18n/ch04.it.json'),
    'i18n/ch04.en.json': readJson('i18n/ch04.en.json'),
    'chapters/ch05.json': readJson('data/chapters/ch05.json'),
    'i18n/ch05.it.json': readJson('i18n/ch05.it.json'),
    'i18n/ch05.en.json': readJson('i18n/ch05.en.json'),
    'chapters/ch06.json': readJson('data/chapters/ch06.json'),
    'i18n/ch06.it.json': readJson('i18n/ch06.it.json'),
    'i18n/ch06.en.json': readJson('i18n/ch06.en.json'),
    'chapters/ch07.json': readJson('data/chapters/ch07.json'),
    'i18n/ch07.it.json': readJson('i18n/ch07.it.json'),
    'i18n/ch07.en.json': readJson('i18n/ch07.en.json'),
    'chapters/ch08.json': readJson('data/chapters/ch08.json'),
    'i18n/ch08.it.json': readJson('i18n/ch08.it.json'),
    'i18n/ch08.en.json': readJson('i18n/ch08.en.json'),
    'chapters/ch09.json': readJson('data/chapters/ch09.json'),
    'i18n/ch09.it.json': readJson('i18n/ch09.it.json'),
    'i18n/ch09.en.json': readJson('i18n/ch09.en.json'),
    'chapters/ch10.json': readJson('data/chapters/ch10.json'),
    'i18n/ch10.it.json': readJson('i18n/ch10.it.json'),
    'i18n/ch10.en.json': readJson('i18n/ch10.en.json'),
    'chapters/ch11.json': readJson('data/chapters/ch11.json'),
    'i18n/ch11.it.json': readJson('i18n/ch11.it.json'),
    'i18n/ch11.en.json': readJson('i18n/ch11.en.json'),
  };
}

describe('readRegistry', () => {
  test('the real index gives the playable chapters in order', () => {
    assert.deepEqual(readRegistry(realIndex()), [
      { id: 'ch01', coming: false },
      { id: 'ch02', coming: false },
      { id: 'ch03', coming: false },
      { id: 'ch04', coming: false },
      { id: 'ch05', coming: false },
      { id: 'ch06', coming: false },
      { id: 'ch07', coming: false },
      { id: 'ch08', coming: false },
      { id: 'ch09', coming: false },
      { id: 'ch10', coming: false },
      { id: 'ch11', coming: false },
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
    assert.equal(registry.length, 11);
    assert.equal(registry[0].id, 'ch01');
    assert.equal(registry[0].coming, false);
    assert.equal(registry[0].chapter.id, 'ch01');
    assert.equal(typeof registry[0].dictionaries.it['ch01.title'], 'string');
    assert.equal(registry[1].chapter.id, 'ch02');
    assert.equal(registry[1].coming, false);
    assert.equal(registry[2].chapter.id, 'ch03');
    assert.equal(registry[2].coming, false);
    assert.equal(registry[3].chapter.id, 'ch04');
    assert.equal(registry[3].coming, false);
    assert.equal(registry[4].chapter.id, 'ch05');
    assert.equal(registry[4].coming, false);
    assert.equal(registry[5].chapter.id, 'ch06');
    assert.equal(registry[5].coming, false);
    assert.equal(registry[6].chapter.id, 'ch07');
    assert.equal(registry[6].coming, false);
    assert.equal(registry[7].chapter.id, 'ch08');
    assert.equal(registry[7].coming, false);
    assert.equal(registry[8].chapter.id, 'ch09');
    assert.equal(registry[8].coming, false);
    assert.equal(registry[9].chapter.id, 'ch10');
    assert.equal(registry[9].coming, false);
    assert.equal(registry[10].chapter.id, 'ch11');
    assert.equal(registry[10].coming, false);

    const fakeIndex = { chapters: [{ id: 'ch01' }, { id: 'ch02', coming: true }] };
    const files = { ...realFiles(), 'chapters/index.json': fakeIndex };
    const comingFake = fakeFetch(files);
    const comingRegistry = await loadRegistry(comingFake.fetchFn);
    assert.deepEqual(comingRegistry[1], { id: 'ch02', coming: true });
    assert.ok(comingFake.requests.every((key) => !key.includes('ch02')));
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
    assert.equal(typeof merged.it['ch02.title'], 'string');
    assert.equal(typeof merged.en['ch02.title'], 'string');
    assert.equal(typeof merged.it['ch03.title'], 'string');
    assert.equal(typeof merged.en['ch03.title'], 'string');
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
