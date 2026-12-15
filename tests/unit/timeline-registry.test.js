import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTimeline, pickChapter } from '../../src/ui/timeline.js';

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
const onePlusComing = [
  { id: 'ch01', coming: false, chapter: ch01 },
  { id: 'ch02', coming: true },
];

function build(chapters, onOpen = () => {}) {
  return createTimeline({ doc, t, chapters, onOpen });
}

function cardsOf(element) {
  return element.children.filter((node) => node.className.startsWith('timeline-card'));
}

function questionsOf(element) {
  return cardsOf(element).map((card) => card.children[1]);
}

function cssRule(css, selector) {
  const start = css.indexOf(selector + ' {');
  return css.slice(start, css.indexOf('}', start) + 1);
}

test('two playable chapters draw year, card, year, card with their ids', () => {
  let opened = null;
  const { element } = build(twoPlayable, (id) => (opened = id));
  assert.deepEqual(
    element.children.map((node) => node.className),
    ['timeline-year', 'timeline-card recommended', 'timeline-year', 'timeline-card'],
  );
  const [first, second] = cardsOf(element);
  assert.equal(first.id, 'chapter-entry');
  assert.equal(second.id, 'chapter-entry-ch02');
  assert.equal(second.dataset.chapter, 'ch02');
  second.click();
  assert.equal(opened, 'ch02');
});

test('with no snapshot the first card is recommended and the second question waits', () => {
  const { element } = build(twoPlayable);
  const [first, second] = cardsOf(element);
  assert.equal(first.className, 'timeline-card recommended');
  assert.equal(second.className, 'timeline-card');
  assert.equal(questionsOf(element)[1].className, 'timeline-question waiting');
});

test('a finished first chapter makes the second one recommended and not waiting', () => {
  const { element, update } = build(twoPlayable);
  update({ stage: 'history' }, 'ch01');
  const [first, second] = cardsOf(element);
  assert.equal(first.dataset.status, 'done');
  assert.equal(second.className, 'timeline-card recommended');
  assert.equal(questionsOf(element)[1].className, 'timeline-question');
});

test('a resumed second chapter is recommended and its status is resume', () => {
  const { element, update } = build(twoPlayable);
  update({ stage: 'bench' }, 'ch02');
  const [first, second] = cardsOf(element);
  assert.equal(second.dataset.status, 'resume');
  assert.equal(second.className, 'timeline-card recommended');
  assert.equal(first.dataset.status, 'new');
});

test('one playable chapter and one coming never mark a card or question', () => {
  const { element, update } = build(onePlusComing);
  const states = [null, { stage: 'bench' }, { stage: 'history' }];
  for (const snapshot of states) {
    update(snapshot, 'ch01');
    assert.ok(cardsOf(element).every((card) => !card.className.includes('recommended')));
    assert.ok(questionsOf(element).every((question) => !question.className.includes('waiting')));
  }
});

test('pickChapter resumes the own chapter, else the first unfinished, else the own one', () => {
  assert.equal(pickChapter(twoPlayable, null, 'ch01').id, 'ch01');
  assert.equal(pickChapter(twoPlayable, { stage: 'history' }, 'ch01').id, 'ch02');
  assert.equal(pickChapter(twoPlayable, { stage: 'bench' }, 'ch02').id, 'ch02');
  assert.equal(pickChapter(twoPlayable, { stage: 'explore', finished: true }, 'ch02').id, 'ch01');
});

test('the breathing card is recommended with a lit border and one 3 s cycle', () => {
  const css = readFileSync(new URL('../../css/timeline.css', import.meta.url), 'utf8');
  const recommended = cssRule(css, '#timeline .timeline-card.recommended');
  assert.ok(recommended.includes('box-shadow'));
  assert.ok(recommended.includes('animation: timeline-breathe 3s ease-in-out 1'));
  assert.ok(css.includes('scale(1.03)'));
  assert.ok(cssRule(css, ":root[data-motion='reduce'] #timeline .timeline-card.recommended").includes('animation: none'));
  assert.ok(cssRule(css, '#timeline .timeline-question.waiting').includes('var(--text-2)'));
});
