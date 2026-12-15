import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { characterView } from '../../src/ui/character-view.js';
import { CHARACTERS_KEY } from '../../src/state/characters.js';

const load = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const ch03 = JSON.parse(load('data/chapters/ch03.json'));

let focused = [];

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
  click() {
    this.listener?.();
  }
  focus(options) {
    focused.push({ id: this.id, options });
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

const brokenStorage = () => ({
  getItem: () => null,
  setItem() {
    throw new Error('quota exceeded');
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

const byId = (node, id) => find(node, (item) => item.id === id);
const answerButton = (node, id) => byId(node, `character-answer-${id}`);

test('the player answer is plain text, neither a reconstructed line nor a quote', () => {
  const section = characterView(contextFor(ch03, fakeStorage()));
  answerButton(section, 'longer').click();
  const player = byId(section, 'character-player');
  assert.equal(player.className.includes('character-balloon'), false);
  assert.equal(player.textContent, 'ch03.characters.answer.longer{}');
  assert.ok(byId(section, 'character-reply').textContent.includes('characters.reconstructed'));
});

test('the answer works when storage cannot save it', () => {
  focused = [];
  const section = characterView(contextFor(ch03, brokenStorage()));
  answerButton(section, 'source').click();
  assert.ok(byId(section, 'character-reply').textContent.includes('ch03.characters.reply.source{}'));
  assert.equal(answerButton(section, 'source'), null);
  assert.equal(answerButton(section, 'longer'), null);
  byId(section, 'character-change').click();
  assert.ok(answerButton(section, 'longer'));
  assert.ok(answerButton(section, 'source'));
});

test('the figure caption is the last child of the quote', () => {
  const section = characterView(contextFor(ch03, fakeStorage()));
  const quote = byId(section, 'character-quote');
  assert.equal(quote.children.at(-1).tag, 'figcaption');
});

test('the player answer rule has no border', () => {
  const css = load('css/characters.css');
  const rule = css.split('\n').find((line) => line.startsWith('#chapter #character-player')) ?? '';
  assert.ok(rule.length > 0);
  assert.equal(/border:|dashed|solid/.test(rule), false);
});

test('the saved storage key is untouched by the fallback test', () => {
  const storage = fakeStorage();
  const section = characterView(contextFor(ch03, storage));
  answerButton(section, 'longer').click();
  assert.deepEqual(JSON.parse(storage.items[CHARACTERS_KEY]), { ch03: 'longer' });
});
