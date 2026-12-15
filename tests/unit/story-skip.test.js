import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hypothesesView, readView } from '../../src/ui/chapter-views.js';
import { skipsStory, storyLink, storySkip } from '../../src/ui/story-skip.js';

const load = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const ch01 = JSON.parse(load('data/chapters/ch01.json'));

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
}

const fakeDocument = () => ({
  documentElement: { lang: 'en' },
  defaultView: { innerHeight: 640 },
  getElementById: () => null,
  createElement: (tag) => new FakeNode(tag),
  createElementNS: (_ns, tag) => new FakeNode(tag),
  createTextNode: (text) => new FakeNode('#text', text),
});

const t = (key) => key;

function viewFor(depth, onSkip = () => {}) {
  const year = new FakeNode('p', 'year');
  const cards = new FakeNode('div', 'cards');
  return readView({
    doc: fakeDocument(),
    t,
    chapter: ch01,
    depth: () => depth,
    picker: { cards: () => cards },
    details: { year: () => year },
    onSkip,
  });
}

test('skipsStory is true only for the researcher depth', () => {
  assert.equal(skipsStory('researcher'), true);
  assert.equal(skipsStory('explorer'), false);
  assert.equal(skipsStory('enthusiast'), false);
  assert.equal(skipsStory(null), false);
  assert.equal(skipsStory(undefined), false);
});

test('storySkip is a labelled button with the skip id and class', () => {
  let taps = 0;
  const node = storySkip(fakeDocument(), t, () => {
    taps += 1;
  });
  assert.equal(node.id, 'story-skip');
  assert.equal(node.className, 'story-skip');
  assert.equal(node.type, 'button');
  assert.equal(node.textContent, 'action.skipStory');
  node.listener();
  assert.equal(taps, 1);
});

test('researcher read view starts with the skip button', () => {
  const view = viewFor('researcher');
  assert.equal(view.children[0].id, 'story-skip');
  assert.equal(view.children.length, 5);
});

test('tapping the researcher skip calls onSkip from the context', () => {
  let skipped = 0;
  const view = viewFor('researcher', () => {
    skipped += 1;
  });
  view.children[0].listener();
  assert.equal(skipped, 1);
});

test('explorer and enthusiast read views have no skip button', () => {
  for (const depth of ['explorer', 'enthusiast']) {
    const view = viewFor(depth);
    assert.equal(view.children.some((child) => child.id === 'story-skip'), false);
    assert.equal(view.children.length, 4);
    assert.equal(view.children[0].textContent, 'year');
  }
});

test('depth picker read view has no skip button', () => {
  const view = viewFor(null);
  assert.equal(view.children[0].textContent, 'cards');
  assert.equal(view.children.some((child) => child.id === 'story-skip'), false);
});

function hypothesesContext(depth, onStory = () => {}) {
  return {
    doc: fakeDocument(),
    t,
    chapter: ch01,
    depth: () => depth,
    onStory,
    tried: [],
    onTest() {},
    aid: { view: () => new FakeNode('div', 'aid'), points: () => [] },
    details: { thumb() {} },
  };
}

test('storyLink is a button with the story-back id, the story class and its label', () => {
  let taps = 0;
  const node = storyLink(fakeDocument(), t, () => {
    taps += 1;
  });
  assert.equal(node.id, 'story-back');
  assert.equal(node.className, 'story-skip');
  assert.equal(node.type, 'button');
  assert.equal(node.textContent, 'action.toStory');
  node.listener();
  assert.equal(taps, 1);
});

test('researcher hypotheses start with the story link and it calls onStory', () => {
  let stories = 0;
  const view = hypothesesView(hypothesesContext('researcher', () => {
    stories += 1;
  }));
  assert.equal(view.children[0].id, 'story-back');
  assert.equal(view.children.length, 3);
  view.children[0].listener();
  assert.equal(stories, 1);
});

test('explorer and enthusiast hypotheses have no story link', () => {
  for (const depth of ['explorer', 'enthusiast']) {
    const view = hypothesesView(hypothesesContext(depth));
    assert.equal(view.children.some((child) => child.id === 'story-back'), false);
    assert.equal(view.children.length, 2);
  }
});
