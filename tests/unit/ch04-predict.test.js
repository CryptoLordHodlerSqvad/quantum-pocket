import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axisLines } from '../../src/chapters/ch04.js';
import { createLinePredict } from '../../src/ui/ch04-predict.js';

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
const chapter = JSON.parse(readFileSync('data/chapters/ch04.json', 'utf8'));
const golden = JSON.parse(readFileSync('tests/physics/golden.json', 'utf8'));
const balmer = golden.hydrogen.balmer_vacuum_reduced_mass;

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return undefined;
}

function build(depth = 'enthusiast', onPick = () => {}) {
  return createLinePredict({ doc, t, chapter, depth, onPick });
}

test('the first three lines are the engine values of the golden cases n = 3, 4, 5', () => {
  const lines = axisLines(chapter);
  const { absolute } = balmer.tolerance;
  balmer.cases.slice(0, 3).forEach((c, i) => {
    assert.ok(Math.abs(lines[i] - c.value) <= absolute);
  });
});

test('the question quotes the first three lines to one decimal', () => {
  const question = find(build().element, 'predict-question').textContent;
  const expected = axisLines(chapter).map((nm) => nm.toFixed(1));
  assert.deepEqual(expected, ['656.5', '486.3', '434.2']);
  for (const value of expected) assert.ok(question.includes(value));
});

test('the enthusiast plus tap moves from 430 to 432', () => {
  const predict = build('enthusiast');
  assert.equal(predict.value(), 430);
  find(predict.element, 'predict-more').click();
  assert.equal(predict.value(), 432);
});

test('the researcher plus tap moves from 430 to 430.5', () => {
  const predict = build('researcher');
  find(predict.element, 'predict-more').click();
  assert.equal(predict.value(), 430.5);
});

test('thirty minus taps at the enthusiast depth stop at the axis minimum 380', () => {
  const predict = build('enthusiast');
  for (let i = 0; i < 30; i++) find(predict.element, 'predict-less').click();
  assert.equal(predict.value(), 380);
});

test('lock reports the value shown and unknown reports unknown', () => {
  let picked;
  const predict = build('enthusiast', (value) => {
    picked = value;
  });
  find(predict.element, 'predict-more').click();
  find(predict.element, 'predict-lock').click();
  assert.equal(picked, 432);
  find(predict.element, 'predict-unknown').click();
  assert.equal(picked, 'unknown');
});

test('the readout uses the ch04 value key', () => {
  const predict = build('enthusiast');
  find(predict.element, 'predict-more').click();
  assert.ok(find(predict.element, 'predict-value').textContent.startsWith('ch04.predict.value'));
  assert.ok(
    find(predict.element, 'predict-range').getAttribute('aria-valuetext').startsWith('ch04.predict.valueText'),
  );
});

test('chapter history words the mark with the axis decimals and the generic text only for a temperature axis', () => {
  const source = readFileSync('src/ui/chapter-history.js', 'utf8');
  assert.ok(source.includes('axis.decimals ?? GUESS_DECIMALS'));
  assert.ok(source.includes("typeof chapter.prediction.axis.temperature === 'number'"));
});
