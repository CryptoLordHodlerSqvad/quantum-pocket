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
