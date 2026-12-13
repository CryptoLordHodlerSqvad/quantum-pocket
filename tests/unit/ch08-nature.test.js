import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURVE_SAMPLES } from '../../src/chapters/ch08.js';
import { countText, distanceChart, natureView, verdictView } from '../../src/ui/ch08-nature.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch08.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const ring = hypothesis('ring');
const charge = hypothesis('charge');
const dots = hypothesis('dots');
const { count, radius } = chapter.prediction.axis.params;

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
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    setAttributeNS(_ns, name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener(_type, listener) {
      this.listener = listener;
    },
    click() {
      this.listener?.();
    },
    querySelector: () => null,
  };
}

function fakeDocument() {
  return {
    documentElement: { lang: 'en' },
    defaultView: { innerHeight: 640 },
    getElementById: () => null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
}

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function findById(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const found = findById(child, id);
    if (found) return found;
  }
  return null;
}

function findCurve(node, curveId) {
  if (node.attributes['data-curve'] === curveId) return node;
  for (const child of node.children) {
    const found = findCurve(child, curveId);
    if (found) return found;
  }
  return null;
}

function texts(node) {
  return [node.textContent, ...node.children.flatMap(texts)];
}

function chartFor({ chosen, ghost = null }) {
  return distanceChart({ doc: fakeDocument(), t, chapter, chosen, ghost });
}

test('distanceChart draws the radius line, the hypothesis and no ghost for dots', () => {
  const chart = chartFor({ chosen: dots });
  assert.equal(chart.element.attributes.class, 'chart chart-distance');
  const line = findCurve(chart.element, 'radius');
  assert.equal(line.attributes.class, 'curve-radius');
  assert.equal(line.attributes.points.split(' ').length, 2);
  assert.equal(findCurve(chart.element, 'hypothesis').attributes.points.split(' ').length, CURVE_SAMPLES);
  assert.equal(findCurve(chart.element, 'ghost'), null);
});

test('distanceChart does not draw a ghost equal to the chosen curve', () => {
  const doc = fakeDocument();
  const view = natureView({ doc, t, chapter, chart: chartFor({ chosen: charge, ghost: dots }), chosen: charge, ghost: dots, count, beyond: 0 });
  assert.equal(findCurve(view, 'ghost'), null);
  assert.ok(!texts(view).includes('chapter.ghost{}'));
});

test('distanceChart draws a different hypothesis as ghost curve with its legend', () => {
  const chart = chartFor({ chosen: dots, ghost: ring });
  assert.equal(findCurve(chart.element, 'ghost').attributes.class, 'curve-ghost');
  const view = verdictView({
    doc: fakeDocument(),
    t,
    chapter,
    chart,
    chosen: dots,
    ghost: ring,
    verdict: { holds: true, count, expected: 68, radius, orbit: 52.9177, fraction: 0.676, beyond: 70, within: 30 },
    depth: () => 'explorer',
  });
  assert.ok(texts(view).includes('chapter.ghost{}'));
});

test('a mark ghost is a legend line only, with no curve', () => {
  const ghost = { mark: { value: 68 } };
  const chart = chartFor({ chosen: dots, ghost });
  assert.equal(findCurve(chart.element, 'ghost'), null);
  const view = verdictView({
    doc: fakeDocument(),
    t,
    chapter,
    chart,
    chosen: dots,
    ghost,
    verdict: { holds: true, count, expected: 68, radius, orbit: 52.9177, fraction: 0.676, beyond: 70, within: 30 },
    depth: () => 'explorer',
  });
  assert.ok(texts(view).includes(`ch08.ghostMark${JSON.stringify({ value: '68', count, radius })}`));
});

test('natureView uses the singular and plural count rows', () => {
  const doc = fakeDocument();
  const chart = chartFor({ chosen: dots });
  const one = natureView({ doc, t, chapter, chart, chosen: dots, ghost: null, count: 1, beyond: 1 });
  assert.equal(findById(one, 'chapter-count').textContent, `ch08.measured.one{"count":1,"beyond":1,"radius":${radius}}`);
  const many = natureView({ doc, t, chapter, chart, chosen: dots, ghost: null, count: 37, beyond: 25 });
  assert.equal(
    findById(many, 'chapter-count').textContent,
    `ch08.measured.other${JSON.stringify({ count: 37, beyond: 25, radius })}`,
  );
});

test('countText picks the singular or the plural key with its params', () => {
  const doc = fakeDocument();
  assert.equal(
    countText(doc, t, { count: 1, beyond: 1, radius: 53 }),
    `ch08.measured.one${JSON.stringify({ count: 1, beyond: 1, radius: 53 })}`,
  );
  assert.equal(
    countText(doc, t, { count: 37, beyond: 25, radius: 53 }),
    `ch08.measured.other${JSON.stringify({ count: 37, beyond: 25, radius: 53 })}`,
  );
});

test('natureView holds a polite live region and the legends in order', () => {
  const view = natureView({ doc: fakeDocument(), t, chapter, chart: chartFor({ chosen: dots }), chosen: dots, ghost: null, count, beyond: 70 });
  const live = findById(view, 'ch08-live');
  assert.equal(live.attributes['aria-live'], 'polite');
  assert.equal(live.attributes['aria-atomic'], 'true');
  const legends = view.children.filter((node) => node.className.startsWith('legend-'));
  assert.deepEqual(
    legends.map((node) => node.className),
    ['legend-hypothesis', 'legend-radius'],
  );
});

