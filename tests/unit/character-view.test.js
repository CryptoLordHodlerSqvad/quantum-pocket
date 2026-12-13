import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { characterView, characterState } from '../../src/ui/character-view.js';
import { hypothesesView } from '../../src/ui/chapter-views.js';
import { CHARACTERS_KEY } from '../../src/state/characters.js';

const load = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const ch01 = JSON.parse(load('data/chapters/ch01.json'));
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

test('chapter 1 has no character: no view and no state', () => {
  const storage = fakeStorage();
  assert.equal(characterView(contextFor(ch01, storage)), null);
  assert.equal(characterState(ch01, storage), null);
});

test('chapter 3 opens with the reconstructed line, the quote and two answers', () => {
  const section = characterView(contextFor(ch03, fakeStorage()));
  assert.equal(section.id, 'character');
  assert.equal(section.tag, 'section');
  const portrait = find(section, (node) => node.attributes.class === 'character-portrait');
  assert.equal(portrait.attributes.role, 'img');
  assert.equal(portrait.attributes['aria-label'], 'ch03.characters.geiger.portrait{}');
  assert.equal(portrait.children.filter((node) => node.tag === 'path').length, ch03.characters.sketch.paths.length);
  assert.ok(byId(section, 'character-line'));
  assert.ok(byId(section, 'character-quote').textContent.includes('chapter.told{}'));
  assert.ok(answerButton(section, 'longer'));
  assert.equal(answerButton(section, 'source').dataset.answer, 'source');
  assert.equal(byId(section, 'character-reply'), null);
  assert.equal(byId(section, 'character-legend').textContent, 'characters.legend{}');
});

test('tapping an answer saves it, shows its reply and focuses the reply', () => {
  focused = [];
  const storage = fakeStorage();
  const section = characterView(contextFor(ch03, storage));
  answerButton(section, 'longer').click();
  assert.deepEqual(JSON.parse(storage.items[CHARACTERS_KEY]), { ch03: 'longer' });
  assert.ok(byId(section, 'character-reply').textContent.includes('ch03.characters.reply.longer{"low":5,"high":90}'));
  assert.deepEqual(focused.at(-1), { id: 'character-reply', options: { preventScroll: true } });
  assert.equal(answerButton(section, 'longer'), null);
  assert.deepEqual(characterState(ch03, storage), {
    screen: 'hypotheses',
    speaker: 'geiger',
    line: 'ch03.characters.line',
    quote: 'ch03.characters.quote',
    answers: ['longer', 'source'],
    answer: 'longer',
    reply: 'ch03.characters.reply.longer',
  });
});

test('the saved answer survives a reload', () => {
  const storage = fakeStorage();
  storage.setItem(CHARACTERS_KEY, JSON.stringify({ ch03: 'longer' }));
  const section = characterView(contextFor(ch03, storage));
  assert.ok(byId(section, 'character-reply'));
  assert.ok(byId(section, 'character-player').textContent.includes('ch03.characters.answer.longer{}'));
});

test('change answer clears the saved answer and focuses the first answer', () => {
  focused = [];
  const storage = fakeStorage();
  storage.setItem(CHARACTERS_KEY, JSON.stringify({ ch03: 'longer' }));
  const section = characterView(contextFor(ch03, storage));
  byId(section, 'character-change').click();
  assert.deepEqual(JSON.parse(storage.items[CHARACTERS_KEY]), {});
  assert.ok(answerButton(section, 'longer'));
  assert.ok(answerButton(section, 'source'));
  assert.deepEqual(focused.at(-1), { id: 'character-answer-longer', options: { preventScroll: true } });
  const state = characterState(ch03, storage);
  assert.equal(state.answer, null);
  assert.equal(state.reply, null);
});

test('the second answer shows its own reply', () => {
  const section = characterView(contextFor(ch03, fakeStorage()));
  answerButton(section, 'source').click();
  assert.ok(byId(section, 'character-reply').textContent.includes('ch03.characters.reply.source{}'));
});

test('hypotheses view puts the character first only where it exists', () => {
  const withCharacter = hypothesesView(contextFor(ch03, fakeStorage()));
  assert.equal(withCharacter.children[0].id, 'character');
  const withoutCharacter = hypothesesView(contextFor(ch01, fakeStorage()));
  assert.equal(withoutCharacter.children[0].textContent, 'aid');
});

test('the stylesheet keeps the two registers and no motion', () => {
  const css = load('css/characters.css');
  const ruleOf = (selector) => css.split('\n').find((line) => line.startsWith(selector)) ?? '';
  assert.ok(ruleOf('.character-balloon').includes('dashed'));
  assert.ok(ruleOf('.character-quote').includes('solid'));
  assert.equal(css.includes('animation'), false);
  assert.equal(css.includes('transition'), false);
});

test('index.html loads the character stylesheet right before the explore styles', () => {
  assert.match(
    load('index.html'),
    /href="\.\/css\/characters\.css">\n<link rel="stylesheet" href="\.\/css\/explore\.css">/,
  );
});

test('theme.css defines the paper and ink tokens in both schemes', () => {
  const css = load('css/theme.css');
  assert.equal(css.match(/--paper:/g).length, 2);
  assert.equal(css.match(/--ink:/g).length, 2);
});
