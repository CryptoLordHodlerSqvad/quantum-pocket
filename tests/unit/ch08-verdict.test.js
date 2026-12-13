import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { distanceChart, verdictView } from '../../src/ui/ch08-nature.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch08.json', import.meta.url), 'utf8'));
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const ring = hypothesis('ring');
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

function texts(node) {
  return [node.textContent, ...node.children.flatMap(texts)];
}

function chartFor({ chosen, ghost = null }) {
  return distanceChart({ doc: fakeDocument(), t, chapter, chosen, ghost });
}

test('verdictView that holds shows the stamp, the wonder, the expected count and the modern line', () => {
  const verdict = { holds: true, count, beyond: 70, within: 30, expected: 68, fraction: 0.676, radius, orbit: 52.9177 };
  const view = verdictView({
    doc: fakeDocument(),
    t,
    chapter,
    chart: chartFor({ chosen: dots }),
    chosen: dots,
    ghost: null,
    verdict,
    depth: () => 'explorer',
  });
  assert.ok(texts(view).includes('chapter.holds{}'));
  assert.ok(texts(view).includes('ch08.wonder{}'));
  assert.equal(
    findById(view, 'ch08-expected').textContent,
    `ch08.expected${JSON.stringify({ expected: 68, count, radius })}`,
  );
  assert.equal(findById(view, 'ch08-modern').textContent, `${chapter.modern.key}{}`);
  assert.equal(findById(view, 'chapter-gap'), null);
});

test('verdictView that does not hold shows the gap with orbit and percent, then the hint', () => {
  const verdict = { holds: false, count, beyond: 70, within: 30, expected: 68, fraction: 0.676, radius, orbit: 52.9177 };
  const view = verdictView({
    doc: fakeDocument(),
    t,
    chapter,
    chart: chartFor({ chosen: ring }),
    chosen: ring,
    ghost: null,
    verdict,
    depth: () => 'explorer',
  });
  assert.equal(
    findById(view, 'chapter-gap').textContent,
    `ch08.gap.ring${JSON.stringify({ beyond: 70, count, radius, within: 30, orbit: '52.9', percent: '68%' })}`,
  );
  assert.ok(texts(view).includes('ch08.hint.ring{}'));
  assert.equal(findById(view, 'ch08-expected'), null);
});

test('orbitals.css styles the radius line', () => {
  const css = readFileSync(new URL('../../css/orbitals.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.curve-radius'));
});

test('orbitals.css draws the dotted swatch of the radius legend at the chapter font size', () => {
  const css = readFileSync(new URL('../../css/orbitals.css', import.meta.url), 'utf8');
  assert.ok(css.includes('.legend-radius::before'));
  assert.ok(css.includes('dotted'));
  assert.ok(css.includes('#chapter .legend-radius'));
});

test('index.html loads orbitals.css right after compton.css', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const compton = '<link rel="stylesheet" href="./css/compton.css">\n';
  assert.ok(html.includes(`${compton}<link rel="stylesheet" href="./css/orbitals.css">\n`));
});
