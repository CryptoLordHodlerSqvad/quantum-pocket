import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTrackPredict } from '../../src/ui/ch09-predict.js';
import { lineMark } from '../../src/ui/ch04-predict.js';
import { curveThumb } from '../../src/ui/thumbs.js';
import { hypothesisPath } from '../../src/chapters/ch09-track.js';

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
    attributes,
    append(...nodes) {
      this.children.push(...nodes);
    },
    setAttribute(name, value) {
      attributes[name] = value;
    },
    setAttributeNS(_ns, name, value) {
      attributes[name] = value;
    },
    getAttribute(name) {
      return attributes[name];
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    querySelector: () => null,
    click() {
      listeners.click();
    },
  };
}

const t = (key, { params } = {}) => `${key}${JSON.stringify(params ?? {})}`;
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const chapter = readJson('data/chapters/ch09.json');
const ch07 = readJson('data/chapters/ch07.json');

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return undefined;
}

function curves(node, found = []) {
  if (node.attributes['data-curve'] !== undefined) found.push(node);
  for (const child of node.children) curves(child, found);
  return found;
}

function docFor(lang) {
  return {
    createElement: fakeElement,
    createElementNS: (_ns, tag) => fakeElement(tag),
    documentElement: { lang },
  };
}

function build(lang, depth = 'enthusiast') {
  const doc = docFor(lang);
  return createTrackPredict({ doc, t, chapter, depth, onPick: () => {} });
}

test('the question quotes the track radius from the engine, to one decimal', () => {
  const predict = build('en-US');
  assert.equal(find(predict.element, 'predict-question').textContent, 'ch09.predict.axis{"radius":"5.0"}');
  assert.equal(find(predict.element, 'predict-value').textContent, 'ch09.predict.value{"value":"1.0"}');
});

test('the radius uses the Italian decimal comma', () => {
  const predict = build('it-IT');
  assert.equal(find(predict.element, 'predict-question').textContent, 'ch09.predict.axis{"radius":"5,0"}');
});

test('the mark on the axis words the value with one decimal', () => {
  assert.equal(lineMark(t, chapter, 2.5, 'en-US'), 'ch09.predictionMark{"value":"2.5"}');
});

test('each hypothesis thumbnail draws its own path', () => {
  const doc = docFor('en-US');
  const points = ['electron', 'positive', 'proton'].map((id) => {
    const hypothesis = chapter.hypotheses.find((h) => h.id === id);
    const [curve] = curves(curveThumb(doc, t, chapter, hypothesis));
    assert.equal(curve.attributes['data-curve'], id);
    assert.equal(curve.attributes.points.split(' ').length, hypothesisPath(chapter, id).length);
    return curve.attributes.points;
  });
  assert.equal(new Set(points).size, 3);
});

test('curveThumb hands the hypothesis id to the kind curve', () => {
  const source = readFileSync('src/ui/thumbs.js', 'utf8');
  assert.ok(
    source.includes('kind.curve(chapter, hypothesis.formula, evenGrid(from, to, THUMB_SAMPLES), hypothesis.id)'),
  );
});

test('the chapter 7 thumbnail still draws its curve', () => {
  const doc = docFor('en-US');
  const hypothesis = ch07.hypotheses.find((h) => h.id === 'debroglie');
  const drawn = curves(curveThumb(doc, t, ch07, hypothesis));
  assert.equal(drawn.length, 1);
  assert.ok(drawn[0].attributes.points.length > 0);
});
