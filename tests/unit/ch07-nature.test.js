import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readings } from '../../src/chapters/ch07-scan.js';
import { collectorChart, scanChart, scanLine, natureView, verdictView } from '../../src/ui/ch07-nature.js';

globalThis.requestAnimationFrame ??= () => 0;

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const chapter = JSON.parse(read('data/chapters/ch07.json'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const transparent = hypothesis('transparent');
const debroglie = hypothesis('debroglie');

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

function curveIds(node) {
  const own = node.attributes['data-curve'] ? [node.attributes['data-curve']] : [];
  return [...own, ...node.children.flatMap(curveIds)];
}

function texts(node) {
  return [node.textContent, ...node.children.flatMap(texts)];
}

function view({ chosen, ghost = null, voltage = 54, count = 0, scans = [], voltages }) {
  const chart = collectorChart({ doc, t, chapter, chosen, ghost, voltages });
  const nature = natureView({ doc, t, chapter, chart, chosen, ghost, voltage, count, scans });
  return { chart, nature };
}

function verdict(chosen, result, picker = null) {
  const { chart } = view({ chosen });
  return verdictView({
    doc,
    t,
    chapter,
    chart,
    chosen,
    ghost: null,
    verdict: result,
    depth: () => 'explorer',
    scans: [],
    picker,
  });
}

test('natureView with de Broglie shows the count, the scan legend and the live region', () => {
  const { chart, nature } = view({ chosen: debroglie, scans: [54] });
  assert.equal(
    byId(nature, 'chapter-count').textContent,
    t('ch07.readings', { params: { count: 0, voltage: 54 } }),
  );
  const scans = byId(nature, 'ch07-scans');
  assert.equal(scans.children.length, 1);
  assert.equal(scans.children[0].className, 'scan-0');
  assert.equal(byId(nature, 'ch07-live').attributes['aria-live'], 'polite');
  assert.deepEqual(curveIds(chart.element), ['hypothesis-0', 'hypothesis-1', 'hypothesis-2']);
});

test('transparent directions draw one vertical line', () => {
  const { chart } = view({ chosen: transparent });
  assert.deepEqual(curveIds(chart.element), ['hypothesis-0']);
  const [a, b] = byCurve(chart.element, 'hypothesis-0').attributes.points.split(' ');
  assert.equal(a.split(',')[0], b.split(',')[0]);
});

test('a mark ghost draws a dashed mark and its legend', () => {
  const ghost = { mark: { value: 55 } };
  const { chart, nature } = view({ chosen: debroglie, ghost, voltages: [54] });
  assert.ok(texts(nature).includes('ch07.ghostMark{"value":"55"}'));
  assert.equal(byCurve(chart.element, 'ghost').attributes.class, 'curve-ghost mark');
});

test('another hypothesis as ghost draws its lines and its legend', () => {
  const { chart, nature } = view({ chosen: transparent, ghost: debroglie });
  assert.ok(texts(nature).includes('chapter.ghost{}'));
  for (const id of ['ghost-0', 'ghost-1', 'ghost-2']) assert.ok(byCurve(chart.element, id));
});

test('the same hypothesis as ghost draws nothing', () => {
  const { chart, nature } = view({ chosen: debroglie, ghost: debroglie });
  assert.equal(byCurve(chart.element, 'ghost-0'), null);
  assert.equal(byCurve(chart.element, 'ghost'), null);
  assert.ok(!texts(nature).includes('chapter.ghost{}'));
});

test('scanLine draws the readings as a dashed second scan', () => {
  const { chart } = view({ chosen: debroglie, voltages: [64] });
  scanLine(chart, 1, readings(chapter, 7, 64).slice(0, 5));
  const curve = byCurve(chart.element, 'scan-1');
  assert.equal(curve.attributes.class, 'curve-scan scan-1');
  assert.equal(curve.attributes.points.split(' ').length, 5);
});

test('scanChart adds every reading and the scan line', () => {
  const chart = scanChart({
    doc,
    t,
    chapter,
    chosen: debroglie,
    ghost: null,
    voltage: 48,
    readings: readings(chapter, 7, 48),
  });
  assert.equal(chart.pointCount(), 29);
  assert.ok(byCurve(chart.element, 'scan-0'));
  assert.deepEqual(curveIds(chart.element), ['hypothesis-0', 'scan-0']);
});

test('verdictView with a gap shows the moved angle, the peaks and the hint', () => {
  const peaks = [
    { voltage: 54, x: 50 },
    { voltage: 64, x: 45 },
    { voltage: 44, x: 57.5 },
  ];
  const node = verdict(transparent, { holds: false, peaks, moved: 12.5 });
  const gap = byId(node, 'chapter-gap');
  assert.ok(gap.textContent.startsWith('ch07.gap'));
  assert.ok(gap.textContent.includes('"moved":12.5'));
  assert.ok(texts(node).includes('ch07.hint.transparent{}'));
  const line = byId(node, 'ch07-peaks');
  assert.ok(line.textContent.startsWith('ch07.peaks'));
  assert.equal(line.textContent.split('ch07.peakAt').length - 1, 3);
});

test('verdictView that holds puts the picker between the stamp and the wonder', () => {
  const picker = fakeElement('div');
  picker.id = 'ch07-voltage-box';
  const node = verdict(debroglie, { holds: true, peaks: [], moved: 0 }, picker);
  const stamp = stampIndex(node);
  assert.equal(node.children[stamp + 1], picker);
  assert.equal(node.children[stamp + 2].textContent, 'ch07.wonder{}');
  assert.equal(byId(node, 'chapter-gap'), null);
});

test('verdictView that holds without picker shows the stamp then the wonder', () => {
  const node = verdict(debroglie, { holds: true, peaks: [], moved: 0 });
  assert.equal(node.children[stampIndex(node) + 1].textContent, 'ch07.wonder{}');
});

test('css/diffraction.css has the scan rules and the dotted third scan', () => {
  const css = read('css/diffraction.css');
  assert.ok(css.includes('.chart-collector .curve-scan {'));
  assert.ok(css.includes('.chart-collector .curve-scan.scan-1 {'));
  assert.ok(css.includes('.chart-collector .curve-scan.scan-2 {'));
  assert.ok(css.includes('#ch07-scans li.scan-2::before'));
});

test('index.html links diffraction.css after stern-gerlach.css', () => {
  const html = read('index.html');
  const stern = html.indexOf('./css/stern-gerlach.css');
  assert.ok(stern >= 0);
  assert.ok(html.slice(stern).split('\n')[1].includes('./css/diffraction.css'));
});
