import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { predictView } from '../../src/ui/chapter-views.js';

const load = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const ch06 = JSON.parse(load('../../data/chapters/ch06.json'));
const ch08 = JSON.parse(load('../../data/chapters/ch08.json'));

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    type: '',
    dataset: {},
    attributes: {},
    children: [],
    listener: null,
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    setAttributeNS(_ns, name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener(_type, listener) {
      this.listener = listener;
    },
    click() {
      this.listener?.();
    },
    querySelector() {
      return find(this, (node) => node.attributes.class === 'chart-curves');
    },
  };
}

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.children ?? []) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

function fakeDocument() {
  return {
    documentElement: { lang: 'en' },
    defaultView: { innerHeight: 640 },
    getElementById: () => null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
}

const t = (key) => key;

function context(chapter, onPick = () => {}) {
  return {
    doc: fakeDocument(),
    t,
    chapter,
    onPick,
    depth: () => 'explorer',
    details: { thumb() {} },
    createPredict() {
      throw new Error('no axis at the explorer depth');
    },
  };
}

const isChoice = (node) => node.className.startsWith('chapter-choice');
const hasThumb = (node) => node.children.some((child) => child.attributes.class?.includes('chart-thumb'));

test('chapter 8 keeps the three drawings and puts «I don\'t know» as a text line', () => {
  let picked = null;
  const view = predictView(context(ch08, (id) => (picked = id)));
  const choices = view.children.filter(isChoice);
  assert.deepEqual(choices.map((node) => node.dataset.choice), ['ring', 'smear', 'dots', 'unknown']);
  for (const node of choices.slice(0, 3)) {
    assert.equal(node.className, 'chapter-choice');
    assert.ok(hasThumb(node));
  }
  const text = choices[3];
  assert.equal(text.tag, 'button');
  assert.equal(text.className, 'chapter-choice choice-text');
  assert.equal(hasThumb(text), false);
  text.click();
  assert.equal(picked, 'unknown');
});

test('chapter 6 keeps a thumbnail on every choice', () => {
  const view = predictView(context(ch06));
  const choices = view.children.filter(isChoice);
  assert.equal(choices.length, 3);
  for (const node of choices) {
    assert.ok(hasThumb(node));
    assert.ok(!node.className.includes('choice-text'));
  }
});

test('predictView keeps the axis hand-off and the textChoice branch in source', () => {
  assert.ok(load('../../src/ui/chapter-views.js').includes('context.createPredict('));
  assert.ok(load('../../css/chapter.css').includes('.chapter-choice.choice-text { min-height: 48px;'));
});
