import { test } from 'node:test';
import assert from 'node:assert/strict';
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
const chapter = {
  year: 1900,
  title: { key: 'ch01.title' },
  problem: { key: 'ch01.problem' },
};

function build(onOpen = () => {}) {
  return createTimeline({ doc, t, chapters: [{ id: 'ch01', coming: false, chapter }, { id: 'ch02', coming: true }], onOpen });
}

function cardOf(element) {
  return element.children[1];
}

function segmentsOf(element) {
  return cardOf(element).children[3].children;
}

test('the year is the plain number of the chapter', () => {
  const { element } = build();
  assert.equal(element.children[0].textContent, '1900');
});

test('the card is the entry button and a click calls onOpen once', () => {
  let calls = 0;
  const { element } = build(() => (calls += 1));
  const card = cardOf(element);
  assert.equal(card.id, 'chapter-entry');
  card.click();
  assert.equal(calls, 1);
});

test('the first two card children are the title and the question', () => {
  const { element } = build();
  const [title, question] = cardOf(element).children;
  assert.equal(title.textContent, t('ch01.title'));
  assert.equal(question.textContent, t('ch01.problem'));
});

test('a fresh timeline is new with no done segment', () => {
  const { element } = build();
  const card = cardOf(element);
  assert.equal(card.dataset.status, 'new');
  assert.equal(card.children[2].textContent, `timeline.new{"total":3}`);
  assert.ok(segmentsOf(element).every((segment) => !segment.className.includes('done')));
});

test('a stage marks the earlier steps done and the current one', () => {
  const { element, update } = build();
  update({ stage: 'bench' });
  const card = cardOf(element);
  assert.equal(card.dataset.status, 'resume');
  assert.equal(
    card.children[2].textContent,
    `timeline.at{"n":2,"total":3,"name":"chapter.step2{}"}`,
  );
  assert.deepEqual(
    segmentsOf(element).map((segment) => segment.className),
    ['timeline-step done', 'timeline-step current', 'timeline-step'],
  );
});

test('the history stage is done with three done segments, and null returns to new', () => {
  const { element, update } = build();
  update({ stage: 'history' });
  const card = cardOf(element);
  assert.equal(card.dataset.status, 'done');
  assert.deepEqual(
    segmentsOf(element).map((segment) => segment.className),
    ['timeline-step done', 'timeline-step done', 'timeline-step done'],
  );
  update(null);
  assert.equal(card.dataset.status, 'new');
});

test('the steps span is hidden from assistive tech', () => {
  const { element } = build();
  assert.equal(cardOf(element).children[3].attributes['aria-hidden'], 'true');
});

test('the last child of the root is the coming-soon line', () => {
  const { element } = build();
  const last = element.children[element.children.length - 1];
  assert.equal(last.textContent, t('chapter.comingSoon'));
});
