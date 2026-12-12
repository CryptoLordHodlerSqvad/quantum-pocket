import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  stepFor,
  snapValue,
  formatTimes,
  createAxisPredict,
} from '../../src/ui/predict-axis.js';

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

const doc = { createElement: fakeElement, documentElement: { lang: 'it' } };
const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const chapter = JSON.parse(readFileSync('data/chapters/ch01.json', 'utf8'));
const axis = chapter.prediction.axis;

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return undefined;
}

function build(depth, onPick = () => {}) {
  return createAxisPredict({ doc, t, chapter, depth, onPick });
}

test('the step comes from the depth and is null for explorer or no axis', () => {
  assert.equal(stepFor(axis, 'researcher'), 0.05);
  assert.equal(stepFor(axis, 'enthusiast'), 0.1);
  assert.equal(stepFor(axis, 'explorer'), null);
  assert.equal(stepFor(axis, null), null);
  assert.equal(stepFor(undefined, 'researcher'), null);
});

test('snapping rounds to the step, clamps to the axis and avoids float drift', () => {
  assert.equal(snapValue(axis, 0.1, 1 + 0.1 + 0.1 + 0.1), 1.3);
  assert.equal(snapValue(axis, 0.05, 1.42), 1.4);
  assert.equal(snapValue(axis, 0.1, -3), 0);
  assert.equal(snapValue(axis, 0.1, 5), 1.7);
});

test('numbers are formatted in the language with fixed decimals', () => {
  assert.equal(formatTimes('it', 1, 1), '1,0');
  assert.equal(formatTimes('en', 1.4, 2), '1.40');
});

test('the researcher steps by 0.05 and locks the value', () => {
  let picked;
  const predict = build('researcher', (value) => {
    picked = value;
  });
  const more = find(predict.element, 'predict-more');
  more.click();
  more.click();
  more.click();
  find(predict.element, 'predict-lock').click();
  assert.equal(picked, 1.15);
  assert.equal(predict.value(), 1.15);
});

test('the enthusiast steps by 0.1 with minus and locks', () => {
  let picked;
  const predict = build('enthusiast', (value) => {
    picked = value;
  });
  const less = find(predict.element, 'predict-less');
  less.click();
  less.click();
  find(predict.element, 'predict-lock').click();
  assert.equal(picked, 0.8);
});

test('plus stops at the axis maximum', () => {
  const predict = build('enthusiast');
  const more = find(predict.element, 'predict-more');
  for (let i = 0; i < 20; i += 1) more.click();
  assert.equal(predict.value(), 1.7);
});

test('the question gets the depth and the rounded Celsius temperatures', () => {
  const predict = build('researcher');
  const question = find(predict.element, 'predict-question');
  assert.equal(
    question.textContent,
    t(axis.key, { depth: 'researcher', params: { reference: 1000, temperature: 1400, room: 20 } }),
  );
});

test('the unknown button reports unknown', () => {
  let picked;
  const predict = build('researcher', (value) => {
    picked = value;
  });
  const unknown = find(predict.element, 'predict-unknown');
  assert.equal(unknown.className, 'more');
  unknown.click();
  assert.equal(picked, 'unknown');
});

test('the readout and the range value text follow a plus tap', () => {
  const predict = build('researcher');
  find(predict.element, 'predict-more').click();
  const range = find(predict.element, 'predict-range');
  assert.equal(range.value, '1.05');
  assert.equal(
    range.getAttribute('aria-valuetext'),
    t('predict.valueText', { params: { value: '1,05', reference: 1000 } }),
  );
  assert.equal(
    find(predict.element, 'predict-value').textContent,
    t('predict.times', { params: { value: '1,05' } }),
  );
});

test('the range input event moves the value', () => {
  const predict = build('enthusiast');
  const range = find(predict.element, 'predict-range');
  range.value = '0.4';
  range.input();
  assert.equal(predict.value(), 0.4);
});

test('the unknown button takes its label and id from the choice without a hypothesis', () => {
  let picked;
  const choices = [{ id: 'pass', key: 'chXX.choice.pass', hypothesis: null }];
  const custom = { ...chapter, prediction: { ...chapter.prediction, choices } };
  const onPick = (value) => {
    picked = value;
  };
  const predict = createAxisPredict({ doc, t, chapter: custom, depth: 'enthusiast', onPick });
  const unknown = find(predict.element, 'predict-unknown');
  assert.equal(unknown.textContent, t('chXX.choice.pass'));
  unknown.click();
  assert.equal(picked, 'pass');
});

test('the enthusiast readout has the same two decimals as the legend and history', () => {
  const predict = build('enthusiast');
  find(predict.element, 'predict-more').click();
  assert.equal(
    find(predict.element, 'predict-value').textContent,
    t('predict.times', { params: { value: '1,10' } }),
  );
});

test('every class in the axis view has a rule in the stylesheets', () => {
  const css = ['chapter', 'predict'].map((name) => readFileSync(`css/${name}.css`, 'utf8')).join('\n');
  const classes = (node) => [...node.className.split(' ').filter(Boolean), ...node.children.flatMap(classes)];
  for (const name of classes(build('researcher').element)) {
    assert.match(css, new RegExp(`\\.${name}(?![\\w-])`), name);
  }
});
