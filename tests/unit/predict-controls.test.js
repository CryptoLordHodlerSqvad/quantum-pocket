import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTranslator } from '../../src/i18n/t.js';
import { markControls, stepFor } from '../../src/ui/predict-axis.js';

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
const dictionary = JSON.parse(readFileSync('i18n/ch02.it.json', 'utf8'));
const ui = JSON.parse(readFileSync('i18n/ui.it.json', 'utf8'));
const t = createTranslator({
  dictionaries: { it: { ...ui, ...dictionary } },
  lang: 'it',
  onMissing: (message) => {
    throw new Error(message);
  },
});
const chapter = JSON.parse(readFileSync('data/chapters/ch02.json', 'utf8'));
const axis = chapter.prediction.axis;
const step = stepFor(axis, 'enthusiast');

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return undefined;
}

function build({ onPick = () => {}, show = () => {} } = {}) {
  return markControls({ doc, t, chapter, axis, step, onPick, show });
}

test('markControls returns the row, lock and unknown nodes in order', () => {
  const { nodes } = build();
  assert.deepEqual(
    nodes.map((node) => node.id),
    ['', 'predict-lock', 'predict-unknown'],
  );
  const row = nodes[0];
  assert.deepEqual(
    row.children.map((node) => node.id),
    ['predict-less', 'predict-range', 'predict-more'],
  );
});

test('show runs once at creation with the start value', () => {
  const shown = [];
  build({ show: (value) => shown.push(value) });
  assert.deepEqual(shown, [axis.start]);
});

test('a plus tap shows start plus step', () => {
  const shown = [];
  const controls = build({ show: (value) => shown.push(value) });
  const { nodes } = controls;
  find(nodes[0], 'predict-more').click();
  assert.deepEqual(shown, [axis.start, axis.start + step]);
  assert.equal(controls.value(), axis.start + step);
});

test('lock picks the current value and unknown picks the null-hypothesis choice', () => {
  const picks = [];
  const { nodes, value } = build({ onPick: (picked) => picks.push(picked) });
  find(nodes[0], 'predict-more').click();
  nodes[1].click();
  nodes[2].click();
  assert.deepEqual(picks, [value(), 'unknown']);
});

test('the predict-lock id is set only in predict-axis.js', () => {
  const axisSource = readFileSync('src/ui/predict-axis.js', 'utf8');
  const energySource = readFileSync('src/ui/ch02-predict.js', 'utf8');
  assert.ok(axisSource.includes('predict-lock'));
  assert.ok(!energySource.includes('predict-lock'));
});

test('value-predict builds its controls with markControls only', () => {
  const source = readFileSync('src/ui/value-predict.js', 'utf8');
  assert.ok(source.includes('markControls'));
  assert.ok(!source.includes('predict-less'));
  assert.ok(!source.includes('predict-lock'));
});

test('ch04-predict builds on createValuePredict', () => {
  const source = readFileSync('src/ui/ch04-predict.js', 'utf8');
  assert.ok(source.includes('createValuePredict('));
});

test('every chapter kind entry sets its markText', () => {
  const kinds = readFileSync('src/ui/chapter-kinds.js', 'utf8');
  const entries = kinds.split('\n').filter((line) => /^\s+\w+: Object\.freeze\(/.test(line));
  assert.ok(entries.length > 0);
  for (const entry of entries) assert.ok(entry.includes('markText:'), entry);
});
