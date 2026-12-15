import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addCheckpoint, crackMark, estimateLine, natureView, pairsChart, verdictView } from '../../src/ui/ch10-nature.js';
import { runPairs, trace } from '../../src/chapters/ch10-pairs.js';

globalThis.requestAnimationFrame ??= () => 0;

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const chapter = JSON.parse(read('data/chapters/ch10.json'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const local = hypothesis('local');
const quantum = hypothesis('quantum');

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    style: {},
    listener: null,
    setAttribute(name, value) { this.attributes[name] = value; },
    setAttributeNS(_ns, name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    addEventListener(_type, listener) { this.listener = listener; },
    click() { this.listener?.(); },
    querySelector: () => null,
  };
}

const doc = {
  documentElement: { lang: 'en' },
  defaultView: { innerHeight: 640 },
  createElementNS: (_ns, tag) => fakeElement(tag),
  createElement: (tag) => fakeElement(tag),
};

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.children) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

const byId = (node, id) => find(node, (n) => n.id === id);
const byCurve = (node, curve) => find(node, (n) => n.attributes['data-curve'] === curve);
const stampIndex = (node) => node.children.findIndex((n) => n.className.includes('chapter-stamp'));

function texts(node) {
  return [node.textContent, ...node.children.flatMap(texts)];
}

function chartOf({ chosen, ghost = null }) {
  return pairsChart({ doc, t, chapter, chosen, ghost });
}

test('pairsChart with quantum chosen draws the wall, the hypothesis and the pair ticks', () => {
  const chart = chartOf({ chosen: quantum });
  assert.equal(chart.element.attributes.class, 'chart chart-bell');
  assert.ok(find(chart.element, (n) => n.attributes.class === 'chart-reference'));
  const hypothesisCurve = byCurve(chart.element, 'hypothesis');
  assert.equal(hypothesisCurve.attributes.class, 'curve-hypothesis');
  const [a, b] = hypothesisCurve.attributes.points.split(' ');
  assert.equal(a.split(',')[1], b.split(',')[1]);
  assert.equal(byCurve(chart.element, 'ghost'), null);
  const labels = texts(chart.element);
  for (const label of ['8', '32', '128', '512', '2,048']) assert.ok(labels.includes(label));
});

test('a mark ghost draws a dashed horizontal line and its legend', () => {
  const chart = chartOf({ chosen: local, ghost: { mark: { value: 2.5 } } });
  assert.equal(byCurve(chart.element, 'ghost').attributes.class, 'curve-ghost mark');
  const nature = natureView({
    doc, t, chapter, chart, chosen: local, ghost: { mark: { value: 2.5 } },
    count: 0, estimate: null, shares: null, last: null,
  });
  assert.ok(texts(nature).includes('ch10.ghostMark{"value":"2.50"}'));
});

test('another hypothesis as ghost draws its line and its legend', () => {
  const chart = chartOf({ chosen: local, ghost: quantum });
  assert.equal(byCurve(chart.element, 'ghost').attributes.class, 'curve-ghost');
  const nature = natureView({
    doc, t, chapter, chart, chosen: local, ghost: quantum,
    count: 0, estimate: null, shares: null, last: null,
  });
  assert.ok(texts(nature).includes('chapter.ghost{}'));
});

test('the same hypothesis as ghost draws nothing', () => {
  const chart = chartOf({ chosen: quantum, ghost: quantum });
  assert.equal(byCurve(chart.element, 'ghost'), null);
  const nature = natureView({
    doc, t, chapter, chart, chosen: quantum, ghost: quantum,
    count: 0, estimate: null, shares: null, last: null,
  });
  assert.ok(!texts(nature).includes('chapter.ghost{}'));
  assert.equal(find(nature, (n) => n.className === 'legend-ghost'), null);
});

test('estimateLine, addCheckpoint and crackMark draw the run', () => {
  const chart = chartOf({ chosen: quantum });
  const points = trace(chapter, runPairs(chapter, 7), 64);
  estimateLine(chart, points);
  const estimate = byCurve(chart.element, 'estimate');
  assert.equal(estimate.attributes.class, 'curve-estimate');
  assert.equal(estimate.attributes.points.split(' ').length, 15);
  const before = chart.pointCount();
  addCheckpoint(chart, points[0]);
  addCheckpoint(chart, points[1]);
  assert.equal(chart.pointCount(), before + 2);
  crackMark(chart, chapter, 64);
  const crack = byCurve(chart.element, 'crack');
  assert.equal(crack.attributes.class, 'curve-crack');
  assert.equal(crack.attributes.points.split(' ').length, 4);
});

test('natureView at the start lists the rows, the chart, the legends and the live region', () => {
  const chart = chartOf({ chosen: quantum });
  const nature = natureView({
    doc, t, chapter, chart, chosen: quantum, ghost: null,
    count: 0, estimate: null, shares: null, last: null,
  });
  const ids = nature.children.map((n) => n.id || n.className);
  assert.deepEqual(ids.slice(0, 4), ['chapter-count', 'ch10-estimate', 'ch10-pair', 'ch10-sides']);
  assert.equal(nature.children[4], chart.element);
  assert.equal(nature.children[5].id, 'ch10-wall');
  assert.equal(nature.children[6].className, 'legend-hypothesis');
  assert.equal(nature.children[6].textContent, 'ch10.curve.quantum{}');
  assert.equal(nature.children[7].id, 'ch10-live');
});

test('verdictView with a gap shows the gap line and the hint', () => {
  const chart = chartOf({ chosen: local });
  const verdict = { holds: false, S: 2.9, error: 0.06, sigmas: 15 };
  const node = verdictView({
    doc, t, chapter, chart, chosen: local, ghost: null, verdict,
    depth: () => 'explorer', count: 0, estimate: null, shares: null,
  });
  assert.equal(
    byId(node, 'chapter-gap').textContent,
    'ch10.gap.local{"s":"2.90","error":"0.06","sigmas":"15.0","wall":2,"ideal":"2.83"}',
  );
  assert.ok(texts(node).includes('ch10.hint.local{}'));
});

test('verdictView that holds shows the stamp then the wonder', () => {
  const chart = chartOf({ chosen: quantum });
  const verdict = { holds: true, S: 2.83, error: 0.06, sigmas: 0.1 };
  const node = verdictView({
    doc, t, chapter, chart, chosen: quantum, ghost: null, verdict,
    depth: () => 'explorer', count: 0, estimate: null, shares: null,
  });
  const stamp = stampIndex(node);
  assert.ok(stamp >= 0);
  assert.equal(node.children[stamp + 1].textContent, 'ch10.wonder{}');
  assert.equal(byId(node, 'chapter-gap'), null);
});
