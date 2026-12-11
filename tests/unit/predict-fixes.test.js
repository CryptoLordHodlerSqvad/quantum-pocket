import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createAxisPredict } from '../../src/ui/predict-axis.js';

function fakeElement(tag) {
  const listeners = {};
  const attributes = {};
  return {
    tag,
    children: [],
    id: '',
    className: '',
    textContent: '',
    style: {},
    value: '',
    append(...nodes) {
      this.children.push(...nodes);
    },
    setAttribute(name, value) {
      attributes[name] = value;
    },
    getAttribute(name) {
      return attributes[name];
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    click() {
      listeners.click();
    },
  };
}

const doc = { createElement: fakeElement, documentElement: { lang: 'it' } };
const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const chapter = JSON.parse(readFileSync('data/chapters/ch01.json', 'utf8'));

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return undefined;
}

test('the range is named after its value text, before and after a tap', () => {
  const predict = createAxisPredict({ doc, t, chapter, depth: 'researcher', onPick: () => {} });
  const range = find(predict.element, 'predict-range');
  assert.equal(range.getAttribute('aria-label'), range.getAttribute('aria-valuetext'));
  find(predict.element, 'predict-more').click();
  assert.equal(range.getAttribute('aria-label'), range.getAttribute('aria-valuetext'));
});

test('the ghost mark is drawn wider and heavier than the other curves', () => {
  const css = readFileSync('css/predict.css', 'utf8');
  assert.ok(css.includes('.curve-ghost.mark { stroke-width: 3; }'));
});

test('chapter.css no longer duplicates the ghost curve rule', () => {
  const css = readFileSync('css/chapter.css', 'utf8');
  assert.ok(!css.includes('.curve-ghost'));
});
