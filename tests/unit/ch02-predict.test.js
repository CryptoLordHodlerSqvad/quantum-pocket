import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTranslator } from '../../src/i18n/t.js';
import { createEnergyPredict } from '../../src/ui/ch02-predict.js';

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

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return undefined;
}

function build(onPick = () => {}) {
  return createEnergyPredict({ doc, t, chapter, depth: 'enthusiast', onPick });
}

test('the enthusiast question names the wavelength in nm and the work function', () => {
  const question = find(build().element, 'predict-question').textContent;
  assert.ok(question.includes('405'));
  assert.ok(question.includes('2,47'));
});

test('the value starts at 1.5 and a plus tap gives 1.6 eV', () => {
  const predict = build();
  assert.equal(predict.value(), 1.5);
  find(predict.element, 'predict-more').click();
  assert.equal(predict.value(), 1.6);
  assert.equal(find(predict.element, 'predict-value').textContent, '1,60 eV');
  assert.equal(
    find(predict.element, 'predict-range').getAttribute('aria-valuetext'),
    '1,60 eV con la luce viola',
  );
});

test('lock reports the value and unknown reports unknown', () => {
  let picked;
  const predict = build((value) => {
    picked = value;
  });
  find(predict.element, 'predict-more').click();
  find(predict.element, 'predict-lock').click();
  assert.equal(picked, 1.6);
  find(predict.element, 'predict-unknown').click();
  assert.equal(picked, 'unknown');
});

test('predictView dispatches the energy axis to createEnergyPredict', () => {
  const source = readFileSync('src/ui/chapter-views.js', 'utf8');
  const body = source.slice(source.indexOf('export function predictView'));
  assert.ok(body.includes('createEnergyPredict'));
});

test('the energy axis has no reference bars', () => {
  const found = [];
  const walk = (node) => {
    if (node.className === 'predict-bars') found.push(node);
    node.children.forEach(walk);
  };
  walk(build().element);
  assert.equal(found.length, 0);
});
