import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hypothesesView } from '../../src/ui/chapter-views.js';

const load = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const ch01 = JSON.parse(load('data/chapters/ch01.json'));
const ch03 = JSON.parse(load('data/chapters/ch03.json'));

class FakeNode {
  constructor(tag, text = '') {
    this.tag = tag;
    this.id = '';
    this.className = '';
    this.attributes = {};
    this.dataset = {};
    this.type = '';
    this.children = [];
    this.listener = null;
    this.ownText = text;
  }
  get textContent() {
    return this.ownText + this.children.map((child) => child.textContent).join('');
  }
  set textContent(value) {
    this.ownText = value;
  }
  setAttribute(name, value) {
    this.attributes[name] = value;
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.children = nodes;
  }
  addEventListener(_type, listener) {
    this.listener = listener;
  }
  querySelector(selector) {
    const id = selector.replace('#', '');
    return find(this, (node) => node.id === id);
  }
}

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.children) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

const fakeDocument = () => ({
  documentElement: { lang: 'en' },
  defaultView: { innerHeight: 640 },
  getElementById: () => null,
  createElement: (tag) => new FakeNode(tag),
  createElementNS: (_ns, tag) => new FakeNode(tag),
  createTextNode: (text) => new FakeNode('#text', text),
});

const fakeStorage = () => ({
  items: {},
  getItem(k) {
    return this.items[k] ?? null;
  },
  setItem(k, v) {
    this.items[k] = v;
  },
});

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function contextFor(chapter, storage) {
  return {
    doc: fakeDocument(),
    t,
    chapter,
    storage,
    aid: { view: () => new FakeNode('div', 'aid'), points: () => [] },
    details: { thumb() {} },
    tried: [],
    onTest() {},
  };
}

test('hypotheses view puts the character after the cards only where it exists', () => {
  const withCharacter = hypothesesView(contextFor(ch03, fakeStorage()));
  assert.equal(withCharacter.children.at(-1).id, 'character');
  assert.equal(withCharacter.children[1].id, 'chapter-cards');
  const withoutCharacter = hypothesesView(contextFor(ch01, fakeStorage()));
  assert.equal(withoutCharacter.children.length, 2);
  assert.equal(withoutCharacter.children[0].textContent, 'aid');
});
