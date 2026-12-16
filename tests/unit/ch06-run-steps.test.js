import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createScanRun } from '../../src/ui/ch06-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch06.json', import.meta.url), 'utf8'));
const { steps: _steps, ...plain } = chapter;
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    style: {},
    dataset: {},
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    setAttributeNS(_ns, name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      this.children = nodes;
    },
    replaceWith(next) {
      this.replacedBy = next;
    },
    addEventListener() {},
    querySelector: () => null,
  };
}

function fakeDoc() {
  const live = fakeElement('div');
  const count = fakeElement('p');
  const nodes = { 'ch06-live': live, 'chapter-count': count };
  return {
    documentElement: { lang: 'en' },
    defaultView: { innerHeight: 640 },
    getElementById: (id) => nodes[id] ?? null,
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
}

function comptonVerdictView(source) {
  useManualTime();
  const run = createScanRun({
    doc: fakeDoc(),
    t,
    chapter: source,
    seed: 1,
    isVisible: () => true,
    onDone: () => {},
    depth: () => 'explorer',
    sound: { tick() {}, chime() {}, thud() {} },
  });
  run.start(hypothesis('compton'), null);
  run.advance(10000);
  return run.view();
}

function hasNode(node, id) {
  if (node.id === id) return true;
  return node.children.some((child) => hasNode(child, id));
}

test('with historical steps the Compton verdict has no angle picker', () => {
  assert.equal(hasNode(comptonVerdictView(chapter), 'ch06-angles-box'), false);
});

test('without steps the Compton verdict keeps the angle picker', () => {
  assert.equal(hasNode(comptonVerdictView(plain), 'ch06-angles-box'), true);
});
