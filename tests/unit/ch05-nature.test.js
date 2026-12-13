import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { separationMm } from '../../src/chapters/ch05.js';
import { plateChart, countRow, natureView, verdictView } from '../../src/ui/ch05-nature.js';
import { holdsParts, gapParts } from '../../src/ui/verdict-parts.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch05.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const bohr = hypothesis('bohr');
const classical = hypothesis('classical');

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

function texts(node) {
  return [node.textContent, ...node.children.flatMap(texts)];
}

test('plateChart draws the mark ghost and marks the plate as silver', () => {
  const doc = fakeDocument();
  const chart = plateChart({ doc, t, chapter, chosen: bohr, ghost: { mark: { value: 0.1 } } });
  const ghost = chart.element.children
    .flatMap((child) => [child, ...child.children])
    .flatMap((child) => [child, ...child.children])
    .find((node) => node.attributes['data-curve'] === 'ghost');
  assert.ok(ghost);
  assert.equal(ghost.attributes.class, 'curve-ghost mark');
  assert.equal(chart.element.attributes.class, 'chart chart-silver');
});

test('plateChart draws the classical hypothesis as a band', () => {
  const doc = fakeDocument();
  const chart = plateChart({ doc, t, chapter, chosen: classical, ghost: null });
  const hypothesisLine = chart.element.children
    .flatMap((child) => [child, ...child.children])
    .flatMap((child) => [child, ...child.children])
    .find((node) => node.attributes['data-curve'] === 'hypothesis');
  assert.equal(hypothesisLine.attributes.class, 'curve-hypothesis band');
});

test('countRow shows the atom count, or the developed plate', () => {
  const doc = fakeDocument();
  const counted = countRow(doc, t, 12, false);
  assert.ok(counted.textContent.startsWith('ch05.atoms'));
  assert.ok(counted.textContent.includes('"count":12'));
  assert.equal(countRow(doc, t, 12, true).textContent, 'ch05.developed{}');
});

test('natureView has a polite live region', () => {
  const doc = fakeDocument();
  const chart = plateChart({ doc, t, chapter, chosen: bohr, ghost: null });
  const view = natureView({ doc, t, chart, chosen: bohr, ghost: null, count: 0, developed: false });
  const live = findById(view, 'ch05-live');
  assert.equal(live.attributes['aria-live'], 'polite');
});

test('verdictView with a gap shows the counts, the separation and the hint', () => {
  const doc = fakeDocument();
  const chart = plateChart({ doc, t, chapter, chosen: classical, ghost: null });
  const view = verdictView({
    doc,
    t,
    chapter,
    chart,
    chosen: classical,
    ghost: null,
    verdict: { holds: false, count: 240, upper: 117, lower: 123 },
    depth: () => 'explorer',
  });
  const gap = findById(view, 'chapter-gap');
  assert.ok(gap.textContent.startsWith('ch05.gap'));
  assert.ok(gap.textContent.includes('"upper":117'));
  assert.ok(texts(view).includes('ch05.hint.classical{}'));
  const separation = findById(view, 'ch05-separation');
  assert.ok(separation.textContent.includes(`"value":"${(separationMm(chapter)).toFixed(2)}"`));
});

test('verdictView that holds shows the wonder and no gap', () => {
  const doc = fakeDocument();
  const chart = plateChart({ doc, t, chapter, chosen: bohr, ghost: null });
  const view = verdictView({
    doc,
    t,
    chapter,
    chart,
    chosen: bohr,
    ghost: null,
    verdict: { holds: true, count: 240, upper: 117, lower: 123 },
    depth: () => 'explorer',
  });
  assert.ok(texts(view).includes('ch05.wonder{}'));
  assert.equal(findById(view, 'chapter-gap'), null);
  assert.ok(findById(view, 'ch05-separation'));
});

test('holdsParts and gapParts return the stamp first', () => {
  const doc = fakeDocument();
  const holds = holdsParts({ doc, t, chapter, depth: () => 'explorer' });
  const gap = gapParts({ doc, t, chapter, chosen: classical, gap: 'gap text' });
  assert.equal(holds.length, 3);
  assert.equal(gap.length, 3);
  assert.equal(holds[0].className, 'chapter-stamp holds');
  assert.equal(gap[0].className, 'chapter-stamp');
  assert.equal(gap[1].textContent, 'gap text');
});

test('stern-gerlach.css has the reduced-motion rule and the developed plate', () => {
  const css = readFileSync(new URL('../../css/stern-gerlach.css', import.meta.url), 'utf8');
  assert.ok(css.includes("data-motion='reduce'"));
  assert.ok(css.includes('.chart-silver.developed'));
});

test('index.html links stern-gerlach.css after spectrum.css', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const spectrum = html.indexOf('./css/spectrum.css');
  assert.ok(spectrum >= 0);
  const nextLine = html.slice(spectrum).split('\n')[1];
  assert.ok(nextLine.includes('./css/stern-gerlach.css'));
});
