import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bellDrawing, settingLine, toGauge } from '../../src/ui/ch10-drawing.js';

function fakeElement(tag) {
  return {
    tag,
    attributes: {},
    children: [],
    textContent: '',
    setAttribute(name, value) { this.attributes[name] = value; },
    setAttributeNS(_ns, name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
  };
}

const doc = {
  documentElement: { lang: 'en' },
  createElementNS: (_ns, tag) => fakeElement(tag),
  createElement: (tag) => fakeElement(tag),
};

function collect(node, predicate, found = []) {
  if (predicate(node)) found.push(node);
  for (const child of node.children) collect(child, predicate, found);
  return found;
}

const byClass = (root, tag, name) =>
  collect(root, (node) => node.tag === tag && node.attributes.class === name);

test('the gauge maps −3, 0 and 3 to the ends and the middle', () => {
  assert.ok(Math.abs(toGauge(-3) - 20) < 1e-9);
  assert.ok(Math.abs(toGauge(0) - 160) < 1e-9);
  assert.ok(Math.abs(toGauge(3) - 300) < 1e-9);
});

test('a setting at 0 degrees runs across its polarizer, at 90 degrees up', () => {
  const flat = settingLine(60, 0);
  assert.ok(Math.abs(flat.x1 - 26) < 1e-9);
  assert.ok(Math.abs(flat.y1 - 56) < 1e-9);
  assert.ok(Math.abs(flat.x2 - 94) < 1e-9);
  assert.ok(Math.abs(flat.y2 - 56) < 1e-9);
  const upright = settingLine(260, 90);
  assert.ok(Math.abs(upright.x1 - 260) < 1e-9);
  assert.ok(Math.abs(upright.x2 - 260) < 1e-9);
  assert.ok(Math.abs(upright.y2 - 22) < 1e-9);
});

test('the drawing holds the polarizers, the settings, the walls and the value dot last', () => {
  const svg = bellDrawing(doc, 'en', { a: 0, b: 22.5, secondDeg: 45, S: 2.83, wall: 2 });
  assert.equal(svg.attributes['aria-hidden'], 'true');
  assert.equal(byClass(svg, 'circle', 'ch10-polarizer').length, 2);
  assert.equal(byClass(svg, 'line', 'ch10-setting').length, 2);
  assert.equal(byClass(svg, 'line', 'ch10-setting second').length, 2);
  const walls = byClass(svg, 'line', 'ch10-wall');
  assert.equal(walls.length, 2);
  assert.ok(Math.abs(Number(walls[0].attributes.x1) - toGauge(-2)) < 0.05);
  assert.ok(Math.abs(Number(walls[1].attributes.x1) - toGauge(2)) < 0.05);
  assert.equal(collect(svg, (node) => node.tag === 'text').length, 7);
  assert.equal(byClass(svg, 'polyline', 'ch10-crack').length, 1);
  const last = svg.children.at(-1);
  assert.equal(last.attributes.class, 'ch10-value');
  assert.ok(Math.abs(Number(last.attributes.cx) - toGauge(2.83)) < 0.05);
});

test('a value past a wall cracks that wall, on either side', () => {
  const negative = bellDrawing(doc, 'en', { a: 0, b: 0, secondDeg: 45, S: -2.83, wall: 2 });
  const [crack] = byClass(negative, 'polyline', 'ch10-crack');
  const xs = crack.attributes.points.split(' ').map((p) => Number(p.split(',')[0]));
  const mean = xs.reduce((sum, x) => sum + x, 0) / xs.length;
  assert.ok(Math.abs(mean - toGauge(-2)) < 1);
  const inside = bellDrawing(doc, 'en', { a: 0, b: 0, secondDeg: 45, S: 2, wall: 2 });
  assert.equal(byClass(inside, 'polyline', 'ch10-crack').length, 0);
  const zero = bellDrawing(doc, 'en', { a: 0, b: 0, secondDeg: 45, S: 0, wall: 2 });
  assert.equal(byClass(zero, 'polyline', 'ch10-crack').length, 0);
});
