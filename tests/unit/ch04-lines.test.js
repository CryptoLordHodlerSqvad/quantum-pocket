import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plateLines } from '../../src/chapters/ch04.js';
import { nextDrawing } from '../../src/chapters/ch04-levels.js';
import { linePicker } from '../../src/ui/ch04-lines.js';
import { createSpectrumRun } from '../../src/ui/ch04-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch04.json', import.meta.url), 'utf8'));
const visible = [400, 700];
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
    replaceChildren(...nodes) {
      this.children = nodes;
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

function walk(node, visit) {
  visit(node);
  for (const child of node.children) walk(child, visit);
}

function findAll(node, predicate) {
  const found = [];
  walk(node, (current) => {
    if (predicate(current)) found.push(current);
  });
  return found;
}

function findById(node, id) {
  return findAll(node, (current) => current.id === id)[0] ?? null;
}

function texts(node) {
  const out = [];
  walk(node, (current) => {
    if (current.textContent) out.push(current.textContent);
  });
  return out;
}

function picker(picked = { line: null, drawing: null }) {
  return linePicker({ doc: fakeDocument(), t, chapter, visible, picked, onPick: () => {} });
}

test('nextDrawing opens the ladder, toggles ladder and orbits on the same line, and opens another line', () => {
  let picked = { line: null, drawing: null };
  picked = nextDrawing(picked, 5);
  assert.deepEqual(picked, { line: 5, drawing: 'ladder' });
  picked = nextDrawing(picked, 5);
  assert.deepEqual(picked, { line: 5, drawing: 'orbits' });
  picked = nextDrawing(picked, 5);
  assert.deepEqual(picked, { line: 5, drawing: 'ladder' });
  assert.deepEqual(nextDrawing(picked, 3), { line: 3, drawing: 'ladder' });
});

test('linePicker has one button per plate line, ultraviolet ones grey and named as such', () => {
  const { element } = picker();
  const buttons = findById(element, 'ch04-lines').children;
  const lines = plateLines(chapter);
  assert.deepEqual(
    buttons.map((button) => Number(button.attributes['data-line'])),
    [3, 4, 5, 6, 7, 8, 9],
  );
  buttons.forEach((button, index) => {
    const { nm } = lines[index];
    const [swatch, label] = button.children;
    const uv = nm < visible[0];
    assert.equal(swatch.className, uv ? 'ch04-swatch uv' : 'ch04-swatch');
    assert.ok(label.textContent.startsWith(uv ? 'ch04.lineUltraviolet{' : 'ch04.line{'));
  });
});

test('update shows the ladder of the picked line and announces it in the same live line', () => {
  const { element, update } = picker();
  const live = findById(element, 'ch04-lines-live');
  update({ line: 5, drawing: 'ladder' });
  const buttons = findById(element, 'ch04-lines').children;
  const pressed = buttons.map((button) => [button.attributes['aria-pressed'], button.attributes['data-line']]);
  assert.deepEqual(
    pressed.filter(([state]) => state === 'true'),
    [['true', '5']],
  );
  const panel = findById(element, 'ch04-drawing');
  assert.equal(panel.children.find((child) => child.tag === 'svg').attributes.role, 'img');
  assert.ok(findById(element, 'ch04-jump').textContent.startsWith('ch04.jump{'));
  assert.ok(findById(element, 'ch04-jump').textContent.includes('"upper":5'));
  assert.ok(live.textContent.startsWith('ch04.showing.ladder{'));
  assert.equal(findById(element, 'ch04-lines-live'), live);
});

test('update shows the orbits of the picked line and keeps the same live node', () => {
  const { element, update } = picker();
  const live = findById(element, 'ch04-lines-live');
  update({ line: 5, drawing: 'orbits' });
  const panel = findById(element, 'ch04-drawing');
  assert.ok(texts(panel).some((text) => text.startsWith('ch04.orbitsLabel')));
  assert.ok(live.textContent.startsWith('ch04.showing.orbits{'));
  assert.equal(findById(element, 'ch04-lines-live'), live);
});

test('the picker under the verdict: taps show ladder, orbits, then reset clears them', () => {
  useManualTime();
  const run = createSpectrumRun({
    doc: fakeDocument(),
    t,
    chapter,
    visible,
    seed: 1,
    isVisible: () => true,
    onDone: () => {},
    depth: () => 'explorer',
    sound: { tick() {}, chime() {}, thud() {} },
  });
  run.start(chapter.hypotheses.find((h) => h.id === 'bohr'), null);
  run.advance(8700);
  assert.equal(run.state().line, null);
  const view = run.view();
  const lineButton = (n) => findAll(view, (node) => node.attributes['data-line'] === String(n))[0];
  lineButton(4).click();
  assert.deepEqual([run.state().line, run.state().drawing], [4, 'ladder']);
  lineButton(4).click();
  assert.deepEqual([run.state().line, run.state().drawing], [4, 'orbits']);
  run.reset();
  assert.deepEqual([run.state().line, run.state().drawing], [null, null]);
});
