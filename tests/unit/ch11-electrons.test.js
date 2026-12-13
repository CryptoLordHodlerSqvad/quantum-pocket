import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { electronHits } from '../../src/chapters/ch11-electrons.js';
import { biprismHit } from '../../src/engine/waves.js';
import { createStream } from '../../src/engine/rng.js';
import { electronPath, electronScreen, electronPicker } from '../../src/ui/ch11-electrons.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const chapter = JSON.parse(read('data/chapters/ch11.json'));
const golden = JSON.parse(read('tests/physics/golden.json'));
const SEED = 7;
const FRAMES = [10, 100, 3000, 20000, 70000];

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
    type: '',
    setAttribute(name, value) { this.attributes[name] = value; },
    setAttributeNS(_ns, name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    addEventListener(_type, listener) { this.listener = listener; },
    click() { this.listener?.(); },
    querySelector: () => null,
  };
}

const doc = {
  documentElement: { lang: 'en' },
  defaultView: { innerHeight: 640 },
  createElementNS: (_ns, tag) => fakeElement(tag),
  createElement: (tag) => fakeElement(tag),
};

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.children) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

const byId = (node, id) => find(node, (n) => n.id === id);
const byClass = (node, name) => find(node, (n) => n.attributes.class === name || n.className === name);
function collect(node) {
  const found = [];
  if (node.className === 'ch11-frame') found.push(node);
  for (const child of node.children) found.push(...collect(child));
  return found;
}

const countM = (d) => d.split('M').length - 1;

test('electronHits gives frozen hits inside the screen with x in periods and y in [0, 1)', () => {
  const hits = electronHits(chapter, SEED, 100);
  assert.equal(hits.length, 100);
  assert.ok(Object.isFrozen(hits));
  for (const hit of hits) {
    assert.ok(Object.isFrozen(hit));
    assert.ok(hit.x >= -2.5 && hit.x <= 2.5);
    assert.ok(hit.y >= 0 && hit.y < 1);
  }
});

test('a larger count keeps the dots of a smaller one', () => {
  assert.deepEqual(electronHits(chapter, SEED, 3000).slice(0, 10), electronHits(chapter, SEED, 10));
});

test('hit 0 is the biprism engine at the first event after the photons', () => {
  const [hit] = electronHits(chapter, SEED, 1);
  const expected = biprismHit(createStream(SEED, 'physics'), 1920, { spacing: 1, halfWidth: 2.5, visibility: 1 });
  assert.equal(hit.x, expected);
});

test('the fringe share matches the ideal 1 + cos over 2 within the golden sigma limit', () => {
  const hits = electronHits(chapter, SEED, 20000);
  const bright = hits.filter((hit) => Math.cos(2 * Math.PI * hit.x) > 0).length;
  const p = 0.5 + 1 / Math.PI;
  const sigma = Math.sqrt((p * (1 - p)) / 20000);
  const limit = golden.thresholds.sigma_limit.value;
  assert.ok(Math.abs(bright / 20000 - p) <= limit * sigma);
});

test('electronPath maps hits to 320 by 180 positions and is empty for no hits', () => {
  assert.equal(electronPath(chapter, [{ x: -2.5, y: 0 }, { x: 0, y: 0.5 }]), 'M0.0 0.0h0.8M160.0 90.0h0.8');
  assert.equal(electronPath(chapter, []), '');
});

test('electronScreen is a hidden svg with a background and the dots path', () => {
  const svg = electronScreen(doc, chapter, [{ x: 0, y: 0.5 }]);
  assert.equal(svg.attributes['aria-hidden'], 'true');
  assert.equal(svg.attributes.viewBox, '0 0 320 180');
  assert.ok(byClass(svg, 'ch11-screen-bg').tag === 'rect');
  assert.ok(byClass(svg, 'ch11-dots').tag === 'path');
});

test('electronPicker lists the five frames with the first one pressed', () => {
  const picker = electronPicker({ doc, t, chapter, seed: SEED, count: 10, onPick: () => {} });
  assert.equal(picker.element.id, 'ch11-electrons');
  const frames = collect(picker.element);
  assert.deepEqual(frames.map((b) => Number(b.attributes['data-count'])), FRAMES);
  assert.equal(frames[0].attributes['aria-pressed'], 'true');
  assert.equal(frames[1].attributes['aria-pressed'], 'false');
  assert.equal(frames[0].textContent, 'ch11.electrons.count{"count":10}');
  assert.equal(frames[3].textContent, 'ch11.electrons.count{"count":20000}');
});

test('electronPicker draws one svg with the chosen dots in the screen box', () => {
  const picker = electronPicker({ doc, t, chapter, seed: SEED, count: 10, onPick: () => {} });
  const box = byId(picker.element, 'ch11-screen-box');
  assert.equal(box.children.length, 1);
  assert.equal(countM(byClass(box, 'ch11-dots').attributes.d), 10);
});

test('a click on another frame calls onPick and a click on the current one does not', () => {
  const picked = [];
  const picker = electronPicker({ doc, t, chapter, seed: SEED, count: 10, onPick: (n) => picked.push(n) });
  const frames = collect(picker.element);
  frames[2].click();
  frames[0].click();
  assert.deepEqual(picked, [3000]);
});

test('update with announce presses one frame, redraws and speaks; without announce the line stays', () => {
  const picker = electronPicker({ doc, t, chapter, seed: SEED, count: 10, onPick: () => {} });
  picker.update(3000, true);
  const frames = collect(picker.element);
  assert.deepEqual(
    frames.map((b) => b.attributes['aria-pressed']),
    ['false', 'false', 'true', 'false', 'false'],
  );
  const box = byId(picker.element, 'ch11-screen-box');
  assert.equal(countM(byClass(box, 'ch11-dots').attributes.d), 3000);
  const live = byId(picker.element, 'ch11-electrons-live');
  assert.equal(live.attributes['aria-live'], 'polite');
  assert.equal(live.textContent, 'ch11.electrons.shown{"count":3000}');
  picker.update(100);
  assert.equal(live.textContent, 'ch11.electrons.shown{"count":3000}');
  assert.equal(countM(byClass(box, 'ch11-dots').attributes.d), 100);
});
