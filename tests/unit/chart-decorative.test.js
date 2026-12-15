import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createChart } from '../../src/ui/chart.js';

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

function axisLabels(element) {
  return element.children
    .filter((node) => node.attributes.class === 'chart-label')
    .map((node) => node.textContent);
}

const labels = { x: 'X', y: 'Y' };

test('decorative chart is hidden from screen readers and still draws its labels', () => {
  const chart = createChart({ doc: fakeDocument(), x: [0, 1], y: [0, 1], labels, decorative: true });
  const { attributes } = chart.element;
  assert.equal(attributes['aria-hidden'], 'true');
  assert.equal(attributes.role, undefined);
  assert.equal(attributes['aria-label'], undefined);
  assert.deepEqual(axisLabels(chart.element), ['X', 'Y']);
});

test('labelled chart without decorative is an image named by its axes', () => {
  const chart = createChart({ doc: fakeDocument(), x: [0, 1], y: [0, 1], labels });
  const { attributes } = chart.element;
  assert.equal(attributes.role, 'img');
  assert.equal(attributes['aria-label'], 'Y, X');
  assert.equal(attributes['aria-hidden'], undefined);
});

test('chart with neither labels nor decorative is hidden from screen readers', () => {
  const chart = createChart({ doc: fakeDocument(), x: [0, 1], y: [0, 1] });
  assert.equal(chart.element.attributes['aria-hidden'], 'true');
  assert.equal(chart.element.attributes.role, undefined);
});
