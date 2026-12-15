import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createViewSwitch, initialView } from '../../src/ui/bench-view-switch.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const KEYS = {
  'bench.viewSwitch': 'Bench drawing',
  'bench.viewSchematic': 'Schematic',
  'bench.view3d': '3D',
};
const t = (key) => KEYS[key];

function fakeElement(tag) {
  const listeners = {};
  return {
    tag,
    id: '',
    className: '',
    type: '',
    textContent: '',
    dataset: {},
    attributes: {},
    children: [],
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    getAttribute(name) {
      return this.attributes[name] ?? null;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    click() {
      listeners.click?.();
    },
  };
}

const doc = { createElement: fakeElement };

test('initialView opens on the only view that exists', () => {
  assert.equal(initialView({ hasSchematic: false, has3d: true, chosen: 'schematic' }), '3d');
  assert.equal(initialView({ hasSchematic: false, has3d: false, chosen: '3d' }), null);
  assert.equal(initialView({ hasSchematic: true, has3d: false, chosen: '3d' }), 'schematic');
});

test('initialView follows the last choice when both views exist', () => {
  assert.equal(initialView({ hasSchematic: true, has3d: true, chosen: '3d' }), '3d');
  assert.equal(initialView({ hasSchematic: true, has3d: true, chosen: 'schematic' }), 'schematic');
  assert.equal(initialView({ hasSchematic: true, has3d: true, chosen: null }), 'schematic');
});

test('the switch holds the schematic then 3D button, with aria-pressed on the current view', () => {
  const { element } = createViewSwitch({ doc, t, current: 'schematic', onChoose: () => {} });
  const [schematic, threeD] = element.children;
  assert.equal(element.id, 'bench-switch');
  assert.equal(element.attributes.role, 'group');
  assert.equal(element.attributes['aria-label'], 'Bench drawing');
  assert.deepEqual(element.children.map((b) => b.id), ['bench-switch-schematic', 'bench-switch-3d']);
  assert.equal(schematic.dataset.view, 'schematic');
  assert.equal(threeD.dataset.view, '3d');
  assert.equal(schematic.textContent, 'Schematic');
  assert.equal(threeD.textContent, '3D');
  assert.equal(schematic.attributes['aria-pressed'], 'true');
  assert.equal(threeD.attributes['aria-pressed'], 'false');
});

test('a click on the 3D button calls onChoose and update flips aria-pressed', () => {
  const chosen = [];
  const { element, update } = createViewSwitch({ doc, t, current: 'schematic', onChoose: (view) => chosen.push(view) });
  const [schematic, threeD] = element.children;
  threeD.click();
  assert.deepEqual(chosen, ['3d']);
  update('3d');
  assert.equal(schematic.attributes['aria-pressed'], 'false');
  assert.equal(threeD.attributes['aria-pressed'], 'true');
});

test('chapter-screen passes settings to the bench view', () => {
  assert.match(read('../../src/ui/chapter-screen.js'), /createBenchView\(\{ doc, t, chapter, sound, stage3d, settings, /);
});

test('chapter-bench shows the bench with the selected instrument twice', () => {
  const source = read('../../src/ui/chapter-bench.js');
  assert.equal(source.split('stage?.show(bench, litPlaces(), selected);').length - 1, 2);
});

test('bench-views chooses and hides through the stage', () => {
  const source = read('../../src/ui/bench-views.js');
  assert.ok(source.includes('settings?.chooseBenchView?.(next)'));
  assert.ok(source.includes('stage.hide()'));
});

test('the files touched by the bench switch stay within 199 lines', () => {
  for (const path of [
    '../../src/ui/bench-view-switch.js',
    '../../src/ui/bench-views.js',
    '../../src/ui/chapter-bench.js',
    '../../src/ui/chapter-screen.js',
    '../../src/ui/screen-style.js',
  ]) {
    assert.ok(read(path).split('\n').length <= 199, path);
  }
});
