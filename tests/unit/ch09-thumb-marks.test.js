import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { curveThumb } from '../../src/ui/thumbs.js';
import { kindOf } from '../../src/chapters/kinds.js';
import { thumbMarks } from '../../src/chapters/ch09.js';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../../data/chapters/${name}.json`, import.meta.url), 'utf8'));
const readDictionary = (lang) =>
  JSON.parse(readFileSync(new URL(`../../i18n/ch09.${lang}.json`, import.meta.url), 'utf8'));
const ch09 = load('ch09');
const ch06 = load('ch06');
const NO_MARKS = ['ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch10', 'ch11'];
const IDS = ['electron', 'positive', 'proton'];

function fakeElement(tag) {
  return {
    tag,
    textContent: '',
    attributes: {},
    children: [],
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    removeAttribute(name) {
      delete this.attributes[name];
    },
    setAttributeNS(_ns, name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener() {},
    querySelector(selector) {
      const className = selector.slice(1);
      return collect(this, (n) => n.attributes.class === className)[0] ?? null;
    },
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

const byTag = (node, tag) => collect(node, (n) => n.tag === tag);

test('the arrow points down for the electron and up for the other two', () => {
  const electron = thumbMarks(ch09, 'electron').arrow;
  assert.ok(electron.to.y < electron.from.y);
  for (const id of ['positive', 'proton']) {
    const arrow = thumbMarks(ch09, id).arrow;
    assert.ok(arrow.to.y > arrow.from.y, id);
  }
});

test('only the proton is heavy', () => {
  assert.equal(thumbMarks(ch09, 'proton').heavy, true);
  assert.equal(thumbMarks(ch09, 'electron').heavy, false);
  assert.equal(thumbMarks(ch09, 'positive').heavy, false);
});

test('the plate lies on y 0 from minus to plus the chamber radius', () => {
  const [a, b] = thumbMarks(ch09, 'electron').plate;
  assert.deepEqual([a, b], [{ x: -7, y: 0 }, { x: 7, y: 0 }]);
});

test('an unknown hypothesis has no marks', () => {
  assert.equal(thumbMarks(ch09, 'nope'), null);
});

test('every alt key exists in both chapter 9 dictionaries', () => {
  for (const id of IDS) {
    const { alt } = thumbMarks(ch09, id);
    for (const lang of ['en', 'it']) {
      assert.ok(Object.hasOwn(readDictionary(lang), alt), `${lang} ${alt}`);
    }
  }
});

test('chapter 9 thumbs are as tall as designed and keep the plot aspect', () => {
  const kind = kindOf(ch09);
  assert.equal(kind.thumbHeight, 180);
  const [d0, d1] = kind.domain(ch09);
  const [r0, r1] = kind.range(ch09);
  const ratio = (d1 - d0) / (r1 - r0);
  assert.ok(Math.abs(ratio / (312 / 140) - 1) < 0.01);
});

test('chapters before 9 and after it have no thumb marks', () => {
  for (const name of NO_MARKS) {
    assert.equal(kindOf(load(name)).thumbMarks, undefined, name);
  }
});

test('the proton thumb is labelled, drawn with plate and arrow, and heavy', () => {
  const svg = curveThumb(fakeDocument(), t, ch09, ch09.hypotheses.find((h) => h.id === 'proton'));
  assert.equal(svg.attributes.role, 'img');
  assert.equal(svg.attributes['aria-label'], 'ch09.thumbAlt.proton');
  assert.equal(svg.attributes['aria-hidden'], undefined);
  assert.equal(byTag(svg, 'line').filter((n) => n.attributes.class === 'thumb-plate').length, 1);
  assert.equal(byTag(svg, 'path').filter((n) => n.attributes.class === 'thumb-arrow').length, 1);
  const [curve] = byTag(svg, 'polyline');
  assert.ok(curve.attributes.class.includes('curve-heavy'));
});

test('chapter 6 thumb keeps aria-hidden', () => {
  const svg = curveThumb(fakeDocument(), t, ch06, ch06.hypotheses.find((h) => h.id === 'compton'));
  assert.equal(svg.attributes['aria-hidden'], 'true');
});
