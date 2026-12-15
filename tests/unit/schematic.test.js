import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSchematic, numberedParts } from '../../src/ui/schematic.js';
import { railSlots } from '../../src/game/bench.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch05.json', import.meta.url), 'utf8'));
const { schematic } = chapter;
const places = railSlots(chapter.instruments);
const dictionaries = ['en', 'it'].map((lang) =>
  JSON.parse(readFileSync(new URL(`../../i18n/ch05.${lang}.json`, import.meta.url), 'utf8')),
);
const t = (key, opts) => (opts?.params ? key + ':' + opts.params.value : key);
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

function withClass(root, className) {
  return walk(root).filter((node) => node.attributes.class === className);
}

function slotRect(root, slot) {
  return walk(root).find((node) => node.attributes['data-schematic-slot'] === slot);
}

function setup(onSlot = () => {}) {
  const view = createSchematic({ doc: fakeDocument(), t, schematic, places, onSlot });
  const [svg, legend, scale] = view.element.children;
  return { ...view, svg, legend, scale };
}

test('numberedParts of an empty bench is empty', () => {
  assert.deepEqual(numberedParts(schematic, {}, places), []);
});

test('numberedParts lists the seven parts of the full bench in order', () => {
  const list = numberedParts(schematic, FULL, places);
  assert.deepEqual(
    list.map((item) => item.part.key),
    [
      'ch05.schematic.oven',
      'ch05.schematic.aperture',
      'ch05.schematic.slit',
      'ch05.schematic.beam',
      'ch05.schematic.knifeEdge',
      'ch05.schematic.section',
      'ch05.schematic.plate',
    ],
  );
  assert.deepEqual(
    list.map((item) => item.n),
    [1, 2, 3, 4, 5, 6, 7],
  );
});

test('draw of the full bench marks every slot mounted and numbers its parts', () => {
  const { draw, state, svg, legend } = setup();
  draw({ bench: FULL, picked: null, lit: [] });
  const view = state();
  assert.deepEqual(view.slots, { source: 'mounted', sample: 'mounted', detector: 'mounted' });
  assert.equal(view.parts.length, 7);
  assert.deepEqual(
    legend.children.map((item) => item.value),
    [1, 2, 3, 4, 5, 6, 7],
  );
  const labels = withClass(svg, 'schematic-dim').map((group) => walk(group).find((n) => n.tag === 'text').textContent);
  assert.deepEqual(labels.sort(), ['bench.schematicCm:2.5', 'bench.schematicCm:3.3', 'bench.schematicCm:3.5']);
  assert.ok(withClass(svg, 'schematic-band').length > 0);
});

test('a part in hand shows its ghost on the lit slot, with no callout', () => {
  const { draw, state, svg } = setup();
  draw({ bench: {}, picked: 'flat-pole-magnet', lit: ['sample'] });
  const view = state();
  assert.deepEqual(view.slots, { source: 'empty', sample: 'lit', detector: 'empty' });
  assert.equal(view.ghost, 'flat-pole-magnet');
  assert.ok(withClass(svg, 'schematic-ghost').length > 0);
  assert.equal(withClass(svg, 'schematic-callout').length, 0);
  assert.equal(slotRect(svg, 'sample').attributes.class, 'schematic-slot lit');
});

test('a tap on a slot box calls onSlot with that slot', () => {
  const calls = [];
  const { draw, svg } = setup((slot) => calls.push(slot));
  draw({ bench: {}, picked: null, lit: [] });
  slotRect(svg, 'detector').dispatch('click');
  assert.deepEqual(calls, ['detector']);
});

test('the svg is a labelled image and the scale paragraph is translated', () => {
  const { svg, scale } = setup();
  assert.equal(svg.attributes.role, 'img');
  assert.equal(svg.attributes['aria-label'], 'ch05.schematic.title');
  assert.equal(scale.textContent, 'ch05.schematic.scale');
});

test('every schematic text key exists in both languages', () => {
  const keys = [schematic.label, schematic.scale, ...Object.values(schematic.instruments).flatMap((inst) => inst.parts.map((part) => part.key))];
  for (const dictionary of dictionaries) {
    for (const key of keys) assert.ok(key in dictionary, `${key} missing`);
  }
});

test('every instrument has a schematic entry and every rail slot has a box', () => {
  for (const instrument of chapter.instruments) assert.ok(schematic.instruments[instrument.id], instrument.id);
  const { draw, svg } = setup();
  draw({ bench: {}, picked: null, lit: [] });
  for (const slot of railSlots(chapter.instruments)) assert.ok(slotRect(svg, slot), slot);
});

test('schematic modules have no innerHTML, no hex colour and no literal path data', () => {
  for (const file of ['schematic.js', 'schematic-draw.js']) {
    const source = readFileSync(new URL(`../../src/ui/${file}`, import.meta.url), 'utf8');
    assert.ok(!source.includes('innerHTML'), file);
    assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b/, file);
    assert.doesNotMatch(source, /["'`]M\s*\d/, file);
  }
});
