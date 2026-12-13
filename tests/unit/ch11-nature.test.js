import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clicksChart, natureView, traceLines, verdictView } from '../../src/ui/ch11-nature.js';
import { runPhotons, stepCounts } from '../../src/chapters/ch11-photons.js';

globalThis.requestAnimationFrame ??= () => 0;

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const chapter = JSON.parse(read('data/chapters/ch11.json'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const einstein = hypothesis('einstein');
const woottersZurek = hypothesis('woottersZurek');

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

function curveIds(node) {
  const own = node.attributes['data-curve'] ? [node.attributes['data-curve']] : [];
  return [...own, ...node.children.flatMap(curveIds)];
}

function texts(node) {
  return [node.textContent, ...node.children.flatMap(texts)];
}

const NO_COUNTS = { d1: 0, d2: 0 };

function chartFor({ chosen, ghost = null }) {
  return clicksChart({ doc, t, chapter, chosen, ghost });
}

test('clicksChart with the Wootters-Zurek card draws its two curves and the clicks ticks', () => {
  const { element } = chartFor({ chosen: woottersZurek });
  assert.equal(element.attributes.class, 'chart chart-clicks');
  assert.equal(byCurve(element, 'hypothesis-1').attributes.class, 'curve-hypothesis');
  assert.equal(byCurve(element, 'hypothesis-2').attributes.class, 'curve-hypothesis');
  assert.ok(!curveIds(element).some((id) => id.startsWith('ghost')));
  const labels = texts(element);
  for (const label of ['0', '0.5', '1', '1.5', '2', '10', '40']) {
    assert.ok(labels.includes(label), `tick ${label}`);
  }
});

test('a mark ghost draws two dashed curves and its legend', () => {
  const ghost = { mark: { value: 0.5 } };
  const chart = chartFor({ chosen: einstein, ghost });
  assert.equal(byCurve(chart.element, 'ghost-1').attributes.class, 'curve-ghost mark');
  assert.equal(byCurve(chart.element, 'ghost-2').attributes.class, 'curve-ghost mark');
  const nature = natureView({ doc, t, chapter, chart, chosen: einstein, ghost, count: 0, totals: NO_COUNTS, last: null });
  assert.ok(texts(nature).includes('ch11.ghostMark{"value":"0.50"}'));
  assert.ok(byId(nature, 'ch11-traces'));
});

test('another hypothesis as ghost draws its two curves and the ghost legend', () => {
  const chart = chartFor({ chosen: einstein, ghost: woottersZurek });
  assert.equal(byCurve(chart.element, 'ghost-1').attributes.class, 'curve-ghost');
  const nature = natureView({ doc, t, chapter, chart, chosen: einstein, ghost: woottersZurek, count: 0, totals: NO_COUNTS, last: null });
  assert.ok(texts(nature).includes('chapter.ghost{}'));
});

test('the same hypothesis as ghost draws no ghost and no ghost legend', () => {
  const chart = chartFor({ chosen: woottersZurek, ghost: woottersZurek });
  assert.equal(byCurve(chart.element, 'ghost-1'), null);
  const nature = natureView({ doc, t, chapter, chart, chosen: woottersZurek, ghost: woottersZurek, count: 0, totals: NO_COUNTS, last: null });
  assert.ok(!texts(nature).includes('chapter.ghost{}'));
  assert.ok(!texts(nature).some((text) => text.startsWith('ch11.ghostMark')));
});

test('traceLines draws one trace per detector with a point per step', () => {
  const chart = chartFor({ chosen: woottersZurek });
  traceLines(chart, stepCounts(chapter, runPhotons(chapter, 7), 100));
  const one = byCurve(chart.element, 'trace-1');
  const two = byCurve(chart.element, 'trace-2');
  assert.equal(one.attributes.class, 'curve-trace d1');
  assert.equal(two.attributes.class, 'curve-trace d2');
  assert.equal(one.attributes.points.split(' ').length, 3);
  assert.equal(two.attributes.points.split(' ').length, 3);
});

test('natureView lists the count, the clicks, the chart, the traces, the legend and the live region', () => {
  const chart = chartFor({ chosen: woottersZurek });
  const nature = natureView({ doc, t, chapter, chart, chosen: woottersZurek, ghost: null, count: 0, totals: NO_COUNTS, last: null });
  assert.deepEqual(
    nature.children.map((n) => n.id || n.attributes?.class || n.className),
    ['chapter-count', 'ch11-clicks', 'chart chart-clicks', 'ch11-traces', 'legend-hypothesis', 'ch11-live'],
  );
  assert.equal(nature.children[2], chart.element);
  assert.equal(
    nature.children[4].textContent,
    t('chapter.curve', { params: { name: 'William Wootters, Wojciech Zurek' } }),
  );
});

test('verdictView that does not hold shows the estimate, the gap and the hint', () => {
  const chart = chartFor({ chosen: einstein });
  const verdict = { holds: false, V: 0.71, error: 0.0254, sigmas: 11.6 };
  const node = verdictView({ doc, t, chapter, chart, chosen: einstein, ghost: null, verdict, depth: () => 'explorer', count: 0, totals: NO_COUNTS });
  assert.ok(byId(node, 'ch11-estimate'));
  assert.equal(
    byId(node, 'chapter-gap').textContent,
    t('ch11.gap.einstein', { params: { v: '0.71', error: '0.03', sigmas: '11.6', ideal: '0.71' } }),
  );
  assert.ok(texts(node).includes('ch11.hint.einstein{}'));
});

test('verdictView that holds shows the stamp, the wonder and then the electrons', () => {
  const chart = chartFor({ chosen: woottersZurek });
  const electrons = fakeElement('div');
  electrons.id = 'ch11-electrons';
  const verdict = { holds: true, V: 0.71, error: 0.0254, sigmas: 0.1 };
  const node = verdictView({ doc, t, chapter, chart, chosen: woottersZurek, ghost: null, verdict, depth: () => 'explorer', count: 0, totals: NO_COUNTS, electrons });
  const stamp = node.children.findIndex((n) => n.className.includes('chapter-stamp'));
  const wonder = node.children.findIndex((n) => n.textContent === 'ch11.wonder{}');
  assert.ok(stamp >= 0);
  assert.equal(wonder, stamp + 1);
  assert.equal(node.children[wonder + 1].tag, 'button');
  assert.equal(node.children[wonder + 2], electrons);
  assert.equal(node.children.at(-1), electrons);
  assert.equal(byId(node, 'chapter-gap'), null);
});

test('verdictView that holds without electrons ends with the More button', () => {
  const chart = chartFor({ chosen: woottersZurek });
  const verdict = { holds: true, V: 0.71, error: 0.0254, sigmas: 0.1 };
  const node = verdictView({ doc, t, chapter, chart, chosen: woottersZurek, ghost: null, verdict, depth: () => 'explorer', count: 0, totals: NO_COUNTS });
  assert.equal(node.children.at(-1).tag, 'button');
});
