import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTimeline } from '../../src/ui/timeline.js';

function fakeElement(tag) {
  const listeners = {};
  return {
    tag,
    children: [],
    id: '',
    className: '',
    textContent: '',
    dataset: {},
    attributes: {},
    append(...nodes) {
      this.children.push(...nodes);
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    click() {
      listeners.click();
    },
  };
}

const doc = { createElement: fakeElement };
const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const ch01 = { year: 1900, title: { key: 'ch01.title' }, problem: { key: 'ch01.problem' } };
const ch02 = { year: 1905, title: { key: 'ch02.title' }, problem: { key: 'ch02.problem' } };
const twoPlayable = [
  { id: 'ch01', coming: false, chapter: ch01 },
  { id: 'ch02', coming: false, chapter: ch02 },
];

function cardsOf(element) {
  return element.children.filter((node) => node.className.startsWith('timeline-card'));
}

function questionsOf(element) {
  return cardsOf(element).map((card) => card.children[1]);
}

test('unguided timeline marks no card and no question', () => {
  const { element, update } = createTimeline({ doc, t, chapters: twoPlayable, onOpen: () => {} });
  update(null, 'ch01', {}, false);
  assert.ok(cardsOf(element).every((card) => !card.className.includes('recommended')));
  assert.ok(questionsOf(element).every((question) => !question.className.includes('waiting')));
  assert.deepEqual(
    cardsOf(element).map((card) => card.className),
    ['timeline-card', 'timeline-card'],
  );
});

test('guided timeline marks the first card recommended and the second question waiting', () => {
  const { element, update } = createTimeline({ doc, t, chapters: twoPlayable, onOpen: () => {} });
  update(null, 'ch01', {}, true);
  assert.equal(cardsOf(element)[0].className, 'timeline-card recommended');
  assert.equal(questionsOf(element)[1].className, 'timeline-question waiting');
});

test('a depth change repaints the marks away', () => {
  const { element, update } = createTimeline({ doc, t, chapters: twoPlayable, onOpen: () => {} });
  update(null, 'ch01', {}, true);
  update(null, 'ch01', {}, false);
  assert.equal(cardsOf(element)[0].className, 'timeline-card');
  assert.equal(questionsOf(element)[1].className, 'timeline-question');
});

test('home shows the order line only for the explorer depth', () => {
  const home = readFileSync(new URL('../../src/ui/home.js', import.meta.url), 'utf8');
  assert.ok(home.includes("depth() === 'explorer'"));
  assert.ok(home.includes("t('home.order')"));
});

test('main passes the depth to the home', () => {
  const main = readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes('depth: () => settings.depth'));
});
