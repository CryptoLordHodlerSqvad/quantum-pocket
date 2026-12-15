import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dimension } from '../../src/ui/schematic-draw.js';

const label = 'label';

function fakeElement(tag) {
  return {
    tag,
    attributes: {},
    children: [],
    textContent: '',
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
  };
}

const doc = { createElementNS: (_ns, tag) => fakeElement(tag) };

function lines(group) {
  return group.children.filter((node) => node.tag === 'line').map((node) => node.attributes);
}

test('a vertical dimension runs along y at its x, with horizontal ticks', () => {
  const group = dimension(doc, { from: 72, to: 88, x: 116, cm: 1 }, label);
  assert.equal(group.attributes.class, 'schematic-dim');
  assert.deepEqual(lines(group), [
    { x1: '116', y1: '72', x2: '116', y2: '88' },
    { x1: '112', y1: '72', x2: '120', y2: '72' },
    { x1: '112', y1: '88', x2: '120', y2: '88' },
  ]);
  const text = group.children[3];
  assert.equal(text.tag, 'text');
  assert.equal(text.textContent, label);
  assert.equal(text.attributes.x, '116');
  assert.equal(text.attributes.y, '101');
  assert.equal(text.attributes['text-anchor'], 'middle');
});

test('a horizontal dimension keeps its attributes', () => {
  const group = dimension(doc, { from: 40, to: 105, y: 132, cm: 2.5 }, label);
  assert.equal(group.attributes.class, 'schematic-dim');
  assert.deepEqual(lines(group), [
    { x1: '40', y1: '132', x2: '105', y2: '132' },
    { x1: '40', y1: '128', x2: '40', y2: '136' },
    { x1: '105', y1: '128', x2: '105', y2: '136' },
  ]);
  const text = group.children[3];
  assert.equal(text.attributes.x, '72.5');
  assert.equal(text.attributes.y, '145');
  assert.equal(text.attributes['text-anchor'], 'middle');
});
