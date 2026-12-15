import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { forwardOf, readRegistry } from '../../src/chapters/registry.js';
import { historyView, chapterMark } from '../../src/ui/chapter-history.js';
import { mainActionFor } from '../../src/ui/chapter-actions.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch05.json', import.meta.url), 'utf8'));
const index = JSON.parse(readFileSync(new URL('../../data/chapters/index.json', import.meta.url), 'utf8'));

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    style: {},
    listener: null,
    type: '',
    disabled: false,
    hidden: false,
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    after() {},
    addEventListener(_type, listener) {
      this.listener = listener;
    },
    querySelector: () => null,
  };
}

function fakeDocument() {
  return {
    documentElement: { lang: 'en' },
    createElement: (tag) => fakeElement(tag),
  };
}

const t = (key) => key;

function view(forward, onReplay = () => {}) {
  return historyView({
    doc: fakeDocument(),
    t,
    chapter,
    prediction: null,
    depth: () => 'explorer',
    markText: chapterMark,
    forward,
    onReplay,
  });
}

function allNodes(node) {
  return [node, ...node.children.flatMap(allNodes)];
}

const byId = (root, id) => allNodes(root).find((node) => node.id === id);
const hasText = (root, text) => allNodes(root).some((node) => node.textContent === text);

const sample = [
  { id: 'ch01', coming: false },
  { id: 'ch02', coming: false },
  { id: 'ch03', coming: true },
];

test('forwardOf follows the next registry entry', () => {
  assert.deepEqual(forwardOf(sample, 'ch01'), { kind: 'open', id: 'ch02' });
  assert.deepEqual(forwardOf(sample, 'ch02'), { kind: 'coming' });
  assert.deepEqual(forwardOf(sample, 'ch03'), { kind: 'end' });
  assert.deepEqual(forwardOf(sample, 'ch09'), { kind: 'coming' });
  assert.ok(Object.isFrozen(forwardOf(sample, 'ch01')));
});

test('forwardOf on the real registry', () => {
  const registry = readRegistry(index);
  assert.deepEqual(forwardOf(registry, 'ch10'), { kind: 'open', id: 'ch11' });
  assert.deepEqual(forwardOf(registry, 'ch11'), { kind: 'end' });
});

test('an open forward has no in-page button and no coming-soon or end line', () => {
  const root = view({ kind: 'open', id: 'ch06' });
  assert.equal(byId(root, 'chapter-forward'), undefined);
  assert.equal(hasText(root, 'chapter.comingSoon'), false);
  assert.equal(byId(root, 'chapter-end'), undefined);
  assert.ok(byId(root, 'chapter-replay'));
});

test('a coming forward shows the coming-soon line right before replay', () => {
  for (const root of [view({ kind: 'coming' }), view(undefined)]) {
    const section = root.children.find((node) => node.className === 'chapter-open');
    const replay = byId(root, 'chapter-replay');
    const at = section.children.indexOf(replay);
    assert.equal(byId(root, 'chapter-forward'), undefined);
    assert.equal(section.children[at - 1].id, 'chapter-coming');
    assert.equal(section.children[at - 1].textContent, 'chapter.comingSoon');
    assert.equal(byId(root, 'chapter-end'), undefined);
  }
});

test('an end forward shows the end paragraph and no button', () => {
  const root = view({ kind: 'end' });
  assert.equal(byId(root, 'chapter-forward'), undefined);
  assert.equal(hasText(root, 'chapter.comingSoon'), false);
  const end = byId(root, 'chapter-end');
  assert.equal(end.textContent, 'chapter.end');
  assert.ok(byId(root, 'chapter-next'));
});

test('the history main action leads to the timeline when it is given', () => {
  const run = { paused: false, verdict: null };
  const replay = () => {};
  const toTimeline = () => {};
  assert.deepEqual(mainActionFor('history', run, { replay, toTimeline }), {
    key: 'action.timeline',
    handler: toTimeline,
  });
  assert.deepEqual(mainActionFor('history', run, { replay, toTimeline: null }), {
    key: 'action.replay',
    handler: replay,
  });
});
