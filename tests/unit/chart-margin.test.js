import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createChart, CHART_WIDTH } from '../../src/ui/chart.js';

function fakeDocument() {
  return {
    createElementNS(_ns, tag) {
      const node = {
        tag,
        attributes: {},
        children: [],
        setAttribute(name, value) {
          this.attributes[name] = value;
        },
        append(...nodes) {
          this.children.push(...nodes);
        },
      };
      return node;
    },
  };
}

function clipRect(element) {
  const clip = element.children.find((node) => node.tag === 'clipPath');
  return clip.children.find((node) => node.tag === 'rect').attributes;
}

test('createChart uses a custom margin for the clip rect', () => {
  const chart = createChart({
    doc: fakeDocument(),
    x: [0, 1],
    y: [0, 1],
    width: 320,
    height: 120,
    margin: { left: 4, right: 4, top: 8, bottom: 4 },
  });
  assert.deepEqual(clipRect(chart.element), { x: 4, y: 8, width: 312, height: 108 });
});

test('createChart keeps the label margins when no margin is given', () => {
  const chart = createChart({ doc: fakeDocument(), x: [0, 1], y: [0, 1], width: 320, height: 120 });
  assert.deepEqual(clipRect(chart.element), { x: 48, y: 24, width: 264, height: 52 });
});

test('createChart defaults its width to CHART_WIDTH', () => {
  const chart = createChart({ doc: fakeDocument(), x: [0, 1], y: [0, 1], height: 120 });
  assert.equal(chart.element.attributes.viewBox, `0 0 ${CHART_WIDTH} 120`);
});

test('createChart widens the right margin so a tick label on the right edge is not cut (#42)', () => {
  const ticks = { x: [{ value: 400, label: '400' }, { value: 1200, label: '1,200' }], y: [] };
  const chart = createChart({ doc: fakeDocument(), x: [400, 1200], y: [0, 1], width: 320, height: 120, ticks });
  assert.deepEqual(clipRect(chart.element), { x: 48, y: 24, width: 254.5, height: 52 });
});

test('createChart keeps the right margin when the edge tick label is short', () => {
  const ticks = { x: [{ value: 0, label: '0' }, { value: 5, label: '5' }], y: [] };
  const chart = createChart({ doc: fakeDocument(), x: [0, 5], y: [0, 1], width: 320, height: 120, ticks });
  assert.deepEqual(clipRect(chart.element), { x: 48, y: 24, width: 264, height: 52 });
});
