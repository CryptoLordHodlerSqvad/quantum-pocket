import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createValuePredict } from '../../src/ui/value-predict.js';
import { lineMark } from '../../src/ui/ch04-predict.js';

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
const chapter = JSON.parse(readFileSync('data/chapters/ch07.json', 'utf8'));
const chapter05 = JSON.parse(readFileSync('data/chapters/ch05.json', 'utf8'));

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

test('the question quotes the axis key with the params from the chapter data', () => {
  const question = find(build().element, 'predict-question');
  assert.equal(question.textContent, `ch07.predict.axis${JSON.stringify(chapter.prediction.axis.params)}`);
});

test('the readout starts at 75 with no decimals and follows the depth step', () => {
  const enthusiast = build('enthusiast');
  assert.equal(find(enthusiast.element, 'predict-value').textContent, 'ch07.predict.value{"value":"75"}');
  find(enthusiast.element, 'predict-more').click();
  assert.equal(find(enthusiast.element, 'predict-value').textContent, 'ch07.predict.value{"value":"80"}');
  assert.equal(
    find(enthusiast.element, 'predict-range').getAttribute('aria-valuetext'),
    'ch07.predict.valueText{"value":"80"}',
  );

  const researcher = build('researcher');
  find(researcher.element, 'predict-more').click();
  assert.equal(find(researcher.element, 'predict-value').textContent, 'ch07.predict.value{"value":"76"}');
});

test('lock reports the enthusiast value as a number and unknown reports unknown', () => {
  let picked;
  const predict = build('enthusiast', (value) => {
    picked = value;
  });
  find(predict.element, 'predict-more').click();
  find(predict.element, 'predict-lock').click();
  assert.equal(picked, 80);
  find(predict.element, 'predict-unknown').click();
  assert.equal(picked, 'unknown');
});

test('lineMark words the mark with the ch07 value and no decimals', () => {
  assert.equal(lineMark(t, chapter, 50, 'en-US'), `ch07.predictionMark{"value":"50"}`);
});

test('the ch05 readout keeps two decimals when the axis declares none', () => {
  const predict = build('enthusiast', () => {}, chapter05);
  assert.equal(find(predict.element, 'predict-value').textContent, 'ch05.predict.value{"value":"0.10"}');
});
