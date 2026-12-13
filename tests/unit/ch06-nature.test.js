import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { points } from '../../src/chapters/ch06.js';
import { natureView, scanChart, spectrumChart, verdictView } from '../../src/ui/ch06-nature.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch06.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const thomson = hypothesis('thomson');
const compton = hypothesis('compton');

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

function nature({ chosen, ghost = null }) {
  const doc = fakeDocument();
  const chart = spectrumChart({ doc, t, chapter, chosen, ghost });
  return natureView({ doc, t, chart, chosen, ghost, count: 0, decimals: 1 });
}

test('natureView shows the reading count and a polite live region', () => {
  const view = nature({ chosen: compton });
  const count = findById(view, 'chapter-count');
  assert.equal(count.textContent, 'ch06.readings{"count":0}');
  const live = findById(view, 'ch06-live');
  assert.equal(live.attributes['aria-live'], 'polite');
  assert.ok(findCurve(view, 'hypothesis'));
});

test('natureView legends show the mark ghost value', () => {
  const view = nature({ chosen: compton, ghost: { mark: { value: 73.5 } } });
  assert.ok(texts(view).includes('ch06.ghostMark{"value":"73.5"}'));
});

test('natureView legends show a different hypothesis as ghost', () => {
  const view = nature({ chosen: thomson, ghost: compton });
  assert.ok(texts(view).includes('chapter.ghost{}'));
});

test('verdictView with a gap shows the peak, shift and lambda0 and the hint', () => {
  const doc = fakeDocument();
  const chart = spectrumChart({ doc, t, chapter, chosen: thomson, ghost: null });
  const view = verdictView({
    doc,
    t,
    chapter,
    chart,
    chosen: thomson,
    ghost: null,
    verdict: { holds: false, peak: 73.2, shift: 2.4000000000000057, lambda0: 70.8 },
    depth: () => 'explorer',
    decimals: 1,
  });
  const gap = findById(view, 'chapter-gap');
  assert.equal(gap.textContent, 'ch06.gap{"peak":"73.2","shift":"2.4","lambda0":"70.8"}');
  assert.ok(texts(view).includes('ch06.hint.thomson{}'));
});

test('verdictView that holds shows the wonder and the unshifted line, and no gap', () => {
  const doc = fakeDocument();
  const chart = spectrumChart({ doc, t, chapter, chosen: compton, ghost: null });
  const view = verdictView({
    doc,
    t,
    chapter,
    chart,
    chosen: compton,
    ghost: null,
    verdict: { holds: true, peak: 73.2, shift: 2.4, lambda0: 70.8 },
    depth: () => 'explorer',
    decimals: 1,
  });
  assert.ok(texts(view).includes('ch06.wonder{}'));
  assert.equal(findById(view, 'ch06-unshifted').textContent, 'ch06.unshifted{}');
  assert.equal(findById(view, 'chapter-gap'), null);
});

test('verdictView that holds places the picker after the stamp, or after it only when given', () => {
  const doc = fakeDocument();
  const chart = spectrumChart({ doc, t, chapter, chosen: compton, ghost: null });
  const picker = fakeElement('div');
  picker.id = 'ch06-angles-box';
  const options = {
    doc,
    t,
    chapter,
    chart,
    chosen: compton,
    ghost: null,
    verdict: { holds: true, peak: 73.2, shift: 2.4, lambda0: 70.8 },
    depth: () => 'explorer',
    decimals: 1,
  };
  const withPicker = verdictView({ ...options, picker }).children;
  const stamp = withPicker.findIndex((node) => node.className === 'chapter-stamp holds');
  assert.equal(withPicker[stamp + 1], picker);
  assert.equal(withPicker[stamp + 2].textContent, 'ch06.wonder{}');
  const without = verdictView(options).children;
  const bare = without.findIndex((node) => node.className === 'chapter-stamp holds');
  assert.equal(without[bare + 1].textContent, 'ch06.wonder{}');
});

test('verdictView that does not hold leaves a given picker out of the view', () => {
  const doc = fakeDocument();
  const chart = spectrumChart({ doc, t, chapter, chosen: thomson, ghost: null });
  const picker = fakeElement('div');
  picker.id = 'ch06-angles-box';
  const view = verdictView({
    doc,
    t,
    chapter,
    chart,
    chosen: thomson,
    ghost: null,
    verdict: { holds: false, peak: 73.2, shift: 2.4, lambda0: 70.8 },
    depth: () => 'explorer',
    decimals: 1,
    picker,
  });
  assert.equal(findById(view, 'ch06-angles-box'), null);
});

test('scanChart adds all 41 readings at once', () => {
  const chart = scanChart({
    doc: fakeDocument(),
    t,
    chapter,
    chosen: compton,
    ghost: null,
    angle: 135,
    readings: points(chapter, 7, 135),
  });
  assert.equal(chart.pointCount(), 41);
});
