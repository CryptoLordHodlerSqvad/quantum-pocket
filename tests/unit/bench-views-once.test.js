import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createViewSwitch } from '../../src/ui/bench-view-switch.js';
import { createPrefs } from '../../src/ui/prefs.js';
import { BENCH_VIEWS, SETTINGS_KEY } from '../../src/state/settings.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const KEYS = {
  'bench.viewSwitch': 'Bench drawing',
  'bench.viewSchematic': 'Schematic',
  'bench.view3d': '3D',
};
const t = (key) => KEYS[key];

function fakeElement() {
  return {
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
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener() {},
  };
}

const doc = { createElement: fakeElement };

function fakeStorage() {
  const items = {};
  return {
    writes: 0,
    getItem: (key) => items[key] ?? null,
    setItem(key, value) {
      this.writes += 1;
      items[key] = value;
    },
  };
}

function prefsWith(storage) {
  const settings = { version: 1, depth: null, sound: true, lang: null, motion: null, benchView: null };
  return createPrefs({
    settings,
    storage,
    motion: { set() {}, reduced: () => false, system: () => false, watch() {} },
    sound: { setEnabled() {} },
    lang: 'en',
    chooseLang() {},
    transfer: {},
  });
}

test('the view switch builds one button per BENCH_VIEWS entry, in order', () => {
  const { element } = createViewSwitch({ doc, t, current: 'schematic', onChoose: () => {} });
  assert.deepEqual(element.children.map((b) => b.dataset.view), [...BENCH_VIEWS]);
  assert.deepEqual(
    element.children.map((b) => b.id),
    BENCH_VIEWS.map((view) => `bench-switch-${view}`),
  );
});

test('chooseBenchView keeps a known view and ignores an unknown one', () => {
  const storage = fakeStorage();
  const prefs = prefsWith(storage);
  prefs.chooseBenchView('3d');
  assert.equal(prefs.benchView(), '3d');
  assert.equal(storage.writes, 1);
  prefs.chooseBenchView('4d');
  assert.equal(prefs.benchView(), '3d');
  assert.equal(storage.writes, 1);
  assert.ok(storage.getItem(SETTINGS_KEY).includes('"benchView":"3d"'));
});

test('the schematic band fills with the --band token', () => {
  const rule = read('../../css/schematic.css').split('\n').find((line) => line.startsWith('.schematic-band'));
  assert.ok(rule.includes('var(--band)'));
  assert.ok(!rule.includes('color-mix'));
});

test('--band is defined once per lab style, light and dark', () => {
  const defined = read('../../css/environments.css').match(/--band:/g) ?? [];
  assert.equal(defined.length, 2);
});
