import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPeakPredict } from '../../src/ui/ch06-predict.js';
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
const chapter = JSON.parse(readFileSync('data/chapters/ch06.json', 'utf8'));

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return undefined;
}

function build(depth = 'enthusiast', onPick = () => {}) {
  return createPeakPredict({ doc, t, chapter, depth, onPick });
}

test('the question quotes lambda0 and the angle from the chapter data', () => {
  const { lambda0Pm } = chapter.experiment;
  const { angle } = chapter.prediction.axis;
  const question = find(build().element, 'predict-question').textContent;
  assert.equal(question, `ch06.predict.axis${JSON.stringify({ lambda0: lambda0Pm, angle })}`);
});

test('the readout starts at 70.0 and one plus tap moves to 70.5 at the enthusiast depth', () => {
  const predict = build('enthusiast');
  const readout = find(predict.element, 'predict-value');
  assert.equal(readout.textContent, `ch06.predict.value${JSON.stringify({ value: '70.0' })}`);
  find(predict.element, 'predict-more').click();
  assert.equal(readout.textContent, `ch06.predict.value${JSON.stringify({ value: '70.5' })}`);
  const valueText = find(predict.element, 'predict-range').getAttribute('aria-valuetext');
  assert.equal(valueText, `ch06.predict.valueText${JSON.stringify({ value: '70.5' })}`);
});

test('one plus tap moves to 70.1 at the researcher depth', () => {
  const predict = build('researcher');
  find(predict.element, 'predict-more').click();
  const readout = find(predict.element, 'predict-value');
  assert.equal(readout.textContent, `ch06.predict.value${JSON.stringify({ value: '70.1' })}`);
  const valueText = find(predict.element, 'predict-range').getAttribute('aria-valuetext');
  assert.equal(valueText, `ch06.predict.valueText${JSON.stringify({ value: '70.1' })}`);
});

test('lock reports the value shown and unknown reports unknown', () => {
  let picked;
  const predict = build('enthusiast', (value) => {
    picked = value;
  });
  find(predict.element, 'predict-more').click();
  find(predict.element, 'predict-lock').click();
  assert.equal(picked, 70.5);
  find(predict.element, 'predict-unknown').click();
  assert.equal(picked, 'unknown');
});

test('the history mark words the peak with one decimal', () => {
  const text = lineMark(t, chapter, 73.2, 'en-US');
  assert.equal(text, `ch06.predictionMark${JSON.stringify({ value: '73.2' })}`);
});
