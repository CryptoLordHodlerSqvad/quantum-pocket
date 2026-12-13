import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { curveThumb } from '../../src/ui/thumbs.js';
import { kindOf } from '../../src/chapters/kinds.js';
import { evenGrid } from '../../src/chapters/spectrum.js';
import { hypothesisPath } from '../../src/chapters/ch09-track.js';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../../data/chapters/${name}.json`, import.meta.url), 'utf8'));
const ch09 = load('ch09');
const ch06 = load('ch06');
const OTHER_CHAPTERS = ['ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08'];

function fakeElement(tag) {
  return {
    tag,
    textContent: '',
    attributes: {},
    children: [],
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    setAttributeNS(_ns, name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener() {},
    querySelector: () => null,
  };
}

function fakeDocument() {
  return {
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
}

const t = (key) => key;

function collect(node, predicate, found = []) {
  if (predicate(node)) found.push(node);
  for (const child of node.children) collect(child, predicate, found);
  return found;
}

const curves = (node) => collect(node, (n) => n.attributes['data-curve'] !== undefined);

test('the chapter 9 kind draws each hypothesis by id', () => {
  for (const id of ['electron', 'positive', 'proton']) {
    assert.deepEqual(kindOf(ch09).thumbCurve(ch09, id), hypothesisPath(ch09, id));
  }
  assert.deepEqual(kindOf(ch09).thumbCurve(ch09, undefined), []);
});

test('no chapter before 9 has a thumbnail curve hook', () => {
  for (const name of OTHER_CHAPTERS) {
    assert.equal(kindOf(load(name)).thumbCurve, undefined, name);
  }
});

test('chapter 6 thumbnail uses the chapter angle and keeps its curve', () => {
  const view = curveThumb(fakeDocument(), t, ch06, ch06.hypotheses.find((h) => h.id === 'compton'));
  const [drawn] = curves(view);
  assert.equal(curves(view).length, 1);
  const [from, to] = kindOf(ch06).domain(ch06);
  const expected = kindOf(ch06).curve(ch06, 'compton', evenGrid(from, to, 64));
  assert.equal(drawn.attributes.points.trim().split(' ').length, expected.length);
});
