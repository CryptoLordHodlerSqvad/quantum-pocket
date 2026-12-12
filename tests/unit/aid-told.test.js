import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createAid } from '../../src/ui/aid-view.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

function fakeElement(tag) {
  const listeners = {};
  const attributes = {};
  return {
    tag,
    children: [],
    id: '',
    className: '',
    textContent: '',
    hidden: false,
    focusOptions: null,
    append(...nodes) {
      this.children.push(...nodes);
    },
    setAttribute(name, value) {
      attributes[name] = value;
    },
    getAttribute(name) {
      return attributes[name];
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    click() {
      listeners.click();
    },
    focus(options) {
      this.focusOptions = options;
    },
  };
}

function fakeDocument() {
  const created = [];
  return {
    createElement(tag) {
      const node = fakeElement(tag);
      created.push(node);
      return node;
    },
    getElementById(id) {
      return created.findLast((node) => node.id === id);
    },
  };
}

const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const data = await readJson('../../data/chapters/ch01.json');
const texts = (node) => [node.textContent, ...node.children.flatMap(texts)];
const quoteTexts = (chapter) => {
  const aid = createAid({ doc: fakeDocument(), t, chapter, tried: ['wien', 'wien'], seed: 7, refresh() {} });
  const quote = aid.view().children.find((child) => child.children.length > 0 && child.id !== 'aid-ask');
  return texts(quote);
};

describe('the told line of the aid quote', () => {
  test('a quote without a documented ladder is marked as told', () => {
    const chapter = { ...data, id: 'ch01' };
    assert.ok(quoteTexts(chapter).includes(t('chapter.told')));
  });

  test('a quote from a documented ladder is not marked as told', () => {
    const chapter = { ...data, id: 'ch01', ladder: { grade: 'documented' } };
    assert.equal(quoteTexts(chapter).includes(t('chapter.told')), false);
  });
});
