import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { missingPrerequisites } from '../../src/state/prerequisites.js';
import { knownLines } from '../../src/ui/known-line.js';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const readJson = async (path) => JSON.parse(await read(path));

const ch04 = await readJson('../../data/chapters/ch04.json');
const index = await readJson('../../data/chapters/index.json');
const ids = index.chapters.map((entry) => entry.id);

const EMPTY = { version: 1, chapter: null, snapshot: null };
const finished = { stage: 'explore', hypothesis: null, tried: [], temperature: null, challenges: [], finished: true };
const inBench = { stage: 'bench', hypothesis: null, tried: [], temperature: null, challenges: [] };

test('empty progress leaves both prerequisites of ch04 missing, in order', () => {
  assert.deepEqual(
    missingPrerequisites(ch04, EMPTY).map((entry) => entry.chapter),
    ['ch03', 'ch01'],
  );
});

test('a finished ch01 leaves only ch03 missing', () => {
  const progress = { ...EMPTY, others: { ch01: { snapshot: finished } } };
  assert.deepEqual(missingPrerequisites(ch04, progress).map((entry) => entry.chapter), ['ch03']);
});

test('a prerequisite in progress counts as missing', () => {
  const progress = { ...EMPTY, chapter: 'ch03', snapshot: inBench };
  assert.deepEqual(missingPrerequisites(ch04, progress).map((entry) => entry.chapter), ['ch03', 'ch01']);
});

test('a chapter without prerequisites has none missing', () => {
  assert.deepEqual(missingPrerequisites({ id: 'ch01' }, EMPTY), []);
});

test('every chapter lists at most two prerequisites from the registry, with their known keys', async () => {
  for (const id of ids) {
    const chapter = await readJson(`../../data/chapters/${id}.json`);
    const list = chapter.prerequisites ?? [];
    assert.ok(list.length <= 2, id);
    for (const entry of list) {
      assert.ok(ids.includes(entry.chapter), `${id} -> ${entry.chapter}`);
      assert.notEqual(entry.chapter, id);
      assert.equal(entry.key, `${id}.known.${entry.chapter}`);
    }
  }
  const first = await readJson('../../data/chapters/ch01.json');
  assert.deepEqual(first.prerequisites, []);
});

function fakeElement(tag) {
  const listeners = {};
  return {
    tag,
    children: [],
    className: '',
    textContent: '',
    dataset: {},
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    click() {
      listeners.click();
    },
  };
}

const doc = {
  createElement: fakeElement,
  createTextNode: (text) => ({ text }),
};
const t = (key, o) => key + JSON.stringify(o?.params ?? {});

test('knownLines is empty when nothing is missing', () => {
  assert.deepEqual(knownLines({ doc, t, missing: [], onOpen: () => {} }), []);
});

test('knownLines draws one line with a link that opens its chapter', () => {
  let opened = null;
  const [line] = knownLines({
    doc,
    t,
    missing: [{ chapter: 'ch01', key: 'ch04.known.ch01' }],
    onOpen: (id) => (opened = id),
  });
  assert.equal(line.className, 'chapter-known');
  assert.equal(line.children[0].text, `intro.known{"idea":"ch04.known.ch01{}"} `);
  const [link] = line.children.slice(1);
  assert.equal(link.className, 'chapter-known-link');
  assert.equal(link.dataset.chapter, 'ch01');
  assert.equal(link.textContent, 'ch01.title{}');
  link.click();
  assert.equal(opened, 'ch01');
});

test('the read view places the known lines once, after the year and before the story', async () => {
  const source = await read('../../src/ui/chapter-views.js');
  const body = source.slice(source.indexOf('export function readView'), source.indexOf('export function hypothesesView'));
  assert.equal(body.match(/\.\.\.known\(\)/g).length, 1);
  assert.ok(body.indexOf('...known()') > body.indexOf('details.year(chapter)'));
});

test('main builds the known lines from the missing prerequisites', async () => {
  const source = await read('../../src/main.js');
  assert.ok(source.includes('missingPrerequisites(active.chapter, progress)'));
});
