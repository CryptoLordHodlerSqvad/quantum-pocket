import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { curveThumb } from '../../src/ui/thumbs.js';
import { createChart } from '../../src/ui/chart.js';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../../data/chapters/${name}.json`, import.meta.url), 'utf8'));
const ch06 = load('ch06');
const ch08 = load('ch08');
const hypothesis = (chapter, id) => chapter.hypotheses.find((h) => h.id === id);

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

const pointGroups = (node) => collect(node, (n) => n.attributes.class === 'chart-point');
const curves = (node) => collect(node, (n) => n.attributes['data-curve'] !== undefined);

test('born thumbnail draws the expected dots as small points and no curve', () => {
  const view = curveThumb(fakeDocument(), t, ch08, hypothesis(ch08, 'dots'));
  const groups = pointGroups(view);
  assert.equal(groups.length, 100);
  for (const group of groups) {
    const circle = group.children.find((child) => child.tag === 'circle');
    assert.equal(Number(circle.attributes.r), 1.5);
  }
  assert.equal(curves(view).filter((c) => c.attributes.points).length, 0);
});

test('charge thumbnail keeps its curve and draws no points', () => {
  const view = curveThumb(fakeDocument(), t, ch08, hypothesis(ch08, 'charge'));
  assert.equal(pointGroups(view).length, 0);
  const [curve] = curves(view);
  assert.equal(curve.attributes.points.trim().split(' ').length, 64);
});

test('chapter 6 thumbnail draws its polyline as before and no points', () => {
  const view = curveThumb(fakeDocument(), t, ch06, hypothesis(ch06, 'compton'));
  assert.equal(pointGroups(view).length, 0);
  assert.ok(curves(view).some((c) => c.attributes.points));
});

test('addPoint uses the given radius and the default 4 without one', () => {
  const chart = createChart({ doc: fakeDocument(), x: [0, 1], y: [0, 1] });
  chart.addPoint({ x: 0.5, y: 0.5, sigma: 0, r: 2.5 });
  chart.addPoint({ x: 0.5, y: 0.5, sigma: 0 });
  const [sized, fallback] = pointGroups(chart.element);
  const radius = (group) => group.children.find((child) => child.tag === 'circle').attributes.r;
  assert.equal(radius(sized), 2.5);
  assert.equal(radius(fallback), 4);
});
