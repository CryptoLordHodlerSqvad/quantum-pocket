import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createChapterHeader } from '../../src/ui/chapter-header.js';

function fakeElement(tag) {
  const listeners = {};
  return {
    tag,
    children: [],
    id: '',
    className: '',
    textContent: '',
    append(...nodes) {
      this.children.push(...nodes);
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
const picker = { label: () => fakeElement('button') };
const chapter = { title: { key: 'ch99.title' } };

function build(onBack = () => {}) {
  return createChapterHeader({ doc, t, chapter, picker, onBack });
}

test('the header holds an h1 with the chapter title first', () => {
  const { element } = build();
  assert.equal(element.tag, 'header');
  assert.equal(element.className, 'chapter-header');
  assert.equal(element.children[0].className, 'chapter-nav');
  assert.equal(element.children[1].tag, 'h1');
  assert.equal(element.children[1].textContent, t('ch99.title'));
});

test('the bar holds the step line and the picker label; the nav holds the back button', () => {
  const calls = [];
  const { bar, nav } = build(() => calls.push('back'));
  assert.equal(bar.className, 'chapter-bar');
  assert.equal(bar.children.length, 2);
  assert.equal(nav.className, 'chapter-nav');
  const back = nav.children[0];
  assert.equal(back.id, 'chapter-back');
  back.click();
  assert.deepEqual(calls, ['back']);
});

test('update sets the step line for the bench stage', () => {
  const { bar, update } = build();
  update('bench');
  const stepLine = bar.children[0];
  assert.equal(
    stepLine.textContent,
    t('chapter.stepOf', { params: { n: 2, total: 3, name: t('chapter.step2') } }),
  );
});

test('update sets the step line for the history stage', () => {
  const { bar, update } = build();
  update('history');
  const stepLine = bar.children[0];
  assert.equal(
    stepLine.textContent,
    t('chapter.stepOf', { params: { n: 3, total: 3, name: t('chapter.step3') } }),
  );
});
