import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kind } from '../../src/chapters/ch04.js';
import { plateChart, natureView, verdictView } from '../../src/ui/ch04-nature.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch04.json', import.meta.url), 'utf8'));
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

function nature({ chosen, ghost = null }) {
  const doc = fakeDocument();
  const chart = plateChart({ doc, t, chapter, chosen, ghost });
  return natureView({ doc, t, chart, chosen, ghost, count: 0, decimals: 1 });
}

test('natureView shows the photon count and a polite live region', () => {
  const view = nature({ chosen: bohr });
  const count = findById(view, 'chapter-count');
  assert.equal(count.textContent, 'ch04.photons{"count":0}');
  const live = findById(view, 'ch04-live');
  assert.equal(live.attributes['aria-live'], 'polite');
});

test('natureView legends show the mark ghost', () => {
  const view = nature({ chosen: bohr, ghost: { mark: { value: 410 } } });
  assert.ok(texts(view).some((text) => text.startsWith('ch04.ghostMark{"value":')));
});

test('natureView legends show a different hypothesis as ghost', () => {
  const view = nature({ chosen: classical, ghost: bohr });
  assert.ok(texts(view).includes('chapter.ghost{}'));
});

test('verdictView with a gap shows the gap counts and the hint', () => {
  const doc = fakeDocument();
  const chart = plateChart({ doc, t, chapter, chosen: classical, ghost: null });
  const view = verdictView({
    doc,
    t,
    chapter,
    chart,
    chosen: classical,
    ghost: null,
    verdict: { holds: false, count: 60, lines: 7 },
    depth: () => 'explorer',
    decimals: 1,
  });
  const gap = findById(view, 'chapter-gap');
  assert.equal(gap.textContent, 'ch04.gap{"count":60,"lines":7}');
  assert.ok(texts(view).includes('ch04.hint.classical{}'));
});

test('verdictView that holds shows the wonder text and no gap', () => {
  const doc = fakeDocument();
  const chart = plateChart({ doc, t, chapter, chosen: bohr, ghost: null });
  const view = verdictView({
    doc,
    t,
    chapter,
    chart,
    chosen: bohr,
    ghost: null,
    verdict: { holds: true, count: 60, lines: 7 },
    depth: () => 'explorer',
    decimals: 1,
  });
  assert.ok(texts(view).includes('ch04.wonder{}'));
  assert.equal(findById(view, 'chapter-gap'), null);
});

test('kind domain matches the plate axis used by the chart', () => {
  assert.deepEqual(kind.domain(chapter), [chapter.experiment.plate.min, chapter.experiment.plate.max]);
});
