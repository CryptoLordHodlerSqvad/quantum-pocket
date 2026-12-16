import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSchematic } from '../../src/ui/schematic.js';
import { railSlots } from '../../src/game/bench.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch05.json', import.meta.url), 'utf8'));
const { schematic } = chapter;
const places = railSlots(chapter.instruments);
const t = (key, opts) => (opts?.params ? `${key}:${JSON.stringify(opts.params)}` : key);
const FULL = { source: 'silver-oven', sample: 'knife-edge-magnet', detector: 'glass-plate' };

function fakeElement(tag) {
  const listeners = {};
  return {
    tag,
    attributes: {},
    children: [],
    listeners,
    className: '',
    textContent: '',
    isConnected: false,
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      this.children = nodes;
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    dispatch(type) {
      listeners[type]?.();
    },
  };
}

function fakeDocument() {
  return {
    createElement: fakeElement,
    createElementNS(_ns, tag) {
      return fakeElement(tag);
    },
  };
}

function walk(node, out = []) {
  out.push(node);
  for (const child of node.children) walk(child, out);
  return out;
}

function ghosts(root) {
  return walk(root).filter((node) => node.attributes.class === 'schematic-ghost');
}

function build(depth = null) {
  return createSchematic({ doc: fakeDocument(), t, schematic, places, onSlot: () => {}, depth });
}

for (const depth of ['enthusiast', 'researcher']) {
  test(`depth ${depth} shows the source line under the scale note`, () => {
    const { element } = build(depth);
    const sources = element.children.filter((node) => node.className === 'schematic-source');
    assert.equal(sources.length, 1);
    assert.equal(sources[0].textContent, t('bench.schematicSource', { params: { source: schematic.source } }));
    assert.equal(element.children.indexOf(sources[0]), 3);
  });
}

for (const depth of ['explorer', null]) {
  test(`depth ${depth} shows no source line`, () => {
    const { element } = build(depth);
    assert.equal(walk(element).filter((node) => node.className === 'schematic-source').length, 0);
  });
}

test('a depth function is read on every draw, so the source line follows a depth change', () => {
  let depth = 'explorer';
  const { element, draw } = build(() => depth);
  const sourcesIn = () => element.children.filter((node) => node.className === 'schematic-source');
  draw({ bench: FULL, picked: null, lit: [] });
  assert.equal(sourcesIn().length, 0);
  depth = 'researcher';
  draw({ bench: FULL, picked: null, lit: [] });
  assert.equal(sourcesIn().length, 1);
  assert.equal(element.children.indexOf(sourcesIn()[0]), 3);
  depth = 'explorer';
  draw({ bench: FULL, picked: null, lit: [] });
  assert.equal(sourcesIn().length, 0);
});

test('the svg is described by the lengths paragraph, which is visually hidden', () => {
  const { element, draw } = build();
  const [svg] = element.children;
  assert.equal(svg.attributes['aria-describedby'], 'schematic-lengths');
  draw({ bench: FULL, picked: null, lit: [] });
  const lengths = walk(element).find((node) => node.id === 'schematic-lengths');
  assert.equal(lengths.className, 'visually-hidden');
  const prefix = 'bench.schematicLengths:';
  assert.ok(lengths.textContent.startsWith(prefix));
  const { lengths: text } = JSON.parse(lengths.textContent.slice(prefix.length));
  for (const cm of [2.5, 3.3, 3.5]) {
    assert.ok(text.includes(`bench.schematicCm:{"value":${cm}}`), String(cm));
  }
});

test('an empty bench leaves the lengths text empty', () => {
  const { element, draw } = build();
  draw({ bench: {}, picked: null, lit: [] });
  const lengths = walk(element).find((node) => node.id === 'schematic-lengths');
  assert.equal(lengths.textContent, '');
});

test('a picked part emits its ghost paths once, however many slots are lit', () => {
  const { element, draw } = build();
  const paths = schematic.instruments['flat-pole-magnet'].parts.flatMap((part) => part.paths);
  draw({ bench: {}, picked: 'flat-pole-magnet', lit: ['sample', 'detector'] });
  assert.equal(ghosts(element).length, paths.length);
});

test('no lit slot means no ghost', () => {
  const { element, draw } = build();
  draw({ bench: {}, picked: 'flat-pole-magnet', lit: [] });
  assert.equal(ghosts(element).length, 0);
});
