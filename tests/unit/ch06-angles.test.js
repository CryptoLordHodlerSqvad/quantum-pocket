import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { anglePicker } from '../../src/ui/ch06-angles.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch06.json', import.meta.url), 'utf8'));
const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    listener: null,
    setAttribute(name, value) {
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
  };
}

function fakeDocument() {
  return {
    documentElement: { lang: 'en-US' },
    createElement: (tag) => fakeElement(tag),
  };
}

function findAll(node, predicate) {
  const found = predicate(node) ? [node] : [];
  for (const child of node.children) found.push(...findAll(child, predicate));
  return found;
}

function findById(node, id) {
  return findAll(node, (current) => current.id === id)[0] ?? null;
}

function picker(onPick = () => {}) {
  return anglePicker({ doc: fakeDocument(), t, chapter, angle: 90, onPick });
}

test('anglePicker has one button per angle, 90 pressed at creation, no live text', () => {
  const { element } = picker();
  const buttons = findById(element, 'ch06-angles').children;
  assert.deepEqual(
    buttons.map((button) => Number(button.attributes['data-angle'])),
    [45, 90, 135],
  );
  assert.deepEqual(
    buttons.map((button) => button.attributes['aria-pressed']),
    ['false', 'true', 'false'],
  );
  const shift = findById(element, 'ch06-shift').textContent;
  assert.ok(shift.startsWith('ch06.shiftValue{'));
  assert.ok(shift.includes('"shift":"2.43"'));
  assert.ok(shift.includes('"line":"73.23"'));
  assert.equal(findById(element, 'ch06-angles-live').textContent, '');
});

test('a click on an angle calls onPick with that angle', () => {
  const picked = [];
  const { element } = picker((angle) => picked.push(angle));
  findAll(element, (node) => node.attributes['data-angle'] === '135')[0].click();
  assert.deepEqual(picked, [135]);
});

test('update presses only the chosen angle and announces the peak in the live line', () => {
  const { element, update } = picker();
  const live = findById(element, 'ch06-angles-live');
  update(135, 75);
  const pressed = findById(element, 'ch06-angles').children
    .filter((button) => button.attributes['aria-pressed'] === 'true')
    .map((button) => button.attributes['data-angle']);
  assert.deepEqual(pressed, ['135']);
  const shift = findById(element, 'ch06-shift').textContent;
  assert.ok(shift.includes('"shift":"4.14"'));
  assert.ok(shift.includes('"line":"74.94"'));
  assert.equal(live.textContent, 'ch06.showing{"angle":135,"peak":"75.0"}');
  assert.equal(findById(element, 'ch06-angles-live'), live);
});

test('update at 45 degrees gives the 45 shift values and keeps the live node', () => {
  const { element, update } = picker();
  const live = findById(element, 'ch06-angles-live');
  update(45, 71.4);
  const shift = findById(element, 'ch06-shift').textContent;
  assert.ok(shift.includes('"shift":"0.71"'));
  assert.ok(shift.includes('"line":"71.51"'));
  assert.equal(findById(element, 'ch06-angles-live'), live);
});

test('compton.css gives the angle buttons a 48 px minimum target', () => {
  const css = readFileSync(new URL('../../css/compton.css', import.meta.url), 'utf8');
  assert.match(css, /\.ch06-angle \{[^}]*min-height: 48px;/);
});

test('compton.css lays the angle and target buttons out as wrapping grids without word breaks', () => {
  const css = readFileSync(new URL('../../css/compton.css', import.meta.url), 'utf8');
  assert.match(css, /#ch06-angles \{[^}]*grid-template-columns: repeat\(auto-fit, minmax\(/);
  assert.match(css, /#explore-targets \{[^}]*grid-template-columns: repeat\(auto-fit, minmax\(/);
  assert.doesNotMatch(css, /overflow-wrap: anywhere/);
  assert.match(css, /#explore-box\.ch06-box \{ height: auto; \}/);
});

test('index.html loads compton.css right after spectrum.css', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const spectrum = html.indexOf('href="./css/spectrum.css"');
  const compton = html.indexOf('href="./css/compton.css"');
  assert.ok(spectrum >= 0 && compton > spectrum);
});
