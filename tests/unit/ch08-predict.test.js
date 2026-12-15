import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createValuePredict } from '../../src/ui/value-predict.js';
import { countMark } from '../../src/ui/ch08-predict.js';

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
    input() {
      listeners.input();
    },
  };
}

const doc = { createElement: fakeElement, documentElement: { lang: 'en-US' } };
const t = (key, { params } = {}) => `${key}${JSON.stringify(params)}`;
const chapter = JSON.parse(readFileSync('data/chapters/ch08.json', 'utf8'));
const chapter5 = JSON.parse(readFileSync('data/chapters/ch05.json', 'utf8'));

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return undefined;
}

function build(depth = 'enthusiast', onPick = () => {}, source = chapter) {
  return createValuePredict({ doc, t, chapter: source, depth, onPick });
}

test('the question quotes the count and the radius from the chapter data', () => {
  const { count, radius } = chapter.prediction.axis.params;
  const question = find(build().element, 'predict-question').textContent;
  assert.equal(question, `ch08.predict.axis${JSON.stringify({ count, radius })}`);
});

test('the readout starts at 50 with no decimals', () => {
  const readout = find(build().element, 'predict-value');
  assert.equal(readout.textContent, `ch08.predict.value${JSON.stringify({ value: '50' })}`);
});

test('one plus tap moves to 55 at the enthusiast depth', () => {
  const predict = build('enthusiast');
  find(predict.element, 'predict-more').click();
  const readout = find(predict.element, 'predict-value');
  assert.equal(readout.textContent, `ch08.predict.value${JSON.stringify({ value: '55' })}`);
  const valueText = find(predict.element, 'predict-range').getAttribute('aria-valuetext');
  assert.equal(valueText, `ch08.predict.valueText${JSON.stringify({ value: '55' })}`);
});

test('one plus tap moves to 51 at the researcher depth', () => {
  const predict = build('researcher');
  find(predict.element, 'predict-more').click();
  const readout = find(predict.element, 'predict-value');
  assert.equal(readout.textContent, `ch08.predict.value${JSON.stringify({ value: '51' })}`);
});

test('lock reports 55 after one tap and unknown reports unknown', () => {
  let picked;
  const predict = build('enthusiast', (value) => {
    picked = value;
  });
  find(predict.element, 'predict-more').click();
  find(predict.element, 'predict-lock').click();
  assert.equal(picked, 55);
  find(predict.element, 'predict-unknown').click();
  assert.equal(picked, 'unknown');
});

test('a chapter without decimals keeps two decimals in the readout', () => {
  const readout = find(build('enthusiast', () => {}, chapter5).element, 'predict-value');
  assert.equal(readout.textContent, `ch05.predict.value${JSON.stringify({ value: '0.10' })}`);
});

test('the history mark words the count with no decimals', () => {
  const text = countMark(t, chapter, 68, 'en-US');
  const { count, radius } = chapter.prediction.axis.params;
  assert.equal(text, `ch08.predictionMark${JSON.stringify({ count, radius, value: '68' })}`);
});
