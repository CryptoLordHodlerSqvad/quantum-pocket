import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTimeline } from '../../src/ui/timeline.js';
import { mainActionKey } from '../../src/ui/home.js';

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

test('a finished chapter replaying a stage shows again with all segments done', () => {
  const { element, update } = build();
  update({ stage: 'bench', finished: true });
  const card = cardOf(element);
  assert.equal(card.dataset.status, 'again');
  assert.equal(card.children[2].textContent, `timeline.again{"n":2,"total":3,"name":"chapter.step2{}"}`);
  assert.deepEqual(
    segmentsOf(element).map((segment) => segment.className),
    ['timeline-step done', 'timeline-step done', 'timeline-step done'],
  );
});

test('a finished chapter at explore stays done', () => {
  const { element, update } = build();
  update({ stage: 'explore', finished: true });
  const card = cardOf(element);
  assert.equal(card.dataset.status, 'done');
  assert.equal(card.children[2].textContent, 'timeline.done{}');
});

test('the main action explores a finished chapter at explore', () => {
  assert.equal(mainActionKey({ stage: 'explore', finished: true }), 'action.explore');
});

test('the main action resumes a finished chapter replaying a stage', () => {
  assert.equal(mainActionKey({ stage: 'read', finished: true }), 'action.resume');
});

test('the main action starts a new chapter', () => {
  assert.equal(mainActionKey(null), 'action.start');
});
