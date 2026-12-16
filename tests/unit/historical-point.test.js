import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { drawHistorical, historicalLegends, historicalPoints } from '../../src/ui/historical.js';

const readText = async (path) => readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const readJson = async (path) => JSON.parse(await readText(path));

function fakeElement(tag) {
  const attributes = {};
  return {
    tag,
    children: [],
    className: '',
    textContent: '',
    ownerDocument: null,
    append(...nodes) {
      this.children.push(...nodes);
    },
    setAttribute(name, value) {
      attributes[name] = value;
    },
    getAttribute(name) {
      return attributes[name];
    },
    descendants() {
      return this.children.flatMap((child) => [child, ...child.descendants()]);
    },
    querySelector(selector) {
      const [, id] = /\[data-historical="([^"]+)"\]/.exec(selector);
      return this.descendants().find((node) => node.getAttribute('data-historical') === id) ?? null;
    },
  };
}

function fakeDocument(lang = 'en') {
  const document = {
    documentElement: { lang },
    createElement: (tag) => Object.assign(fakeElement(tag), { ownerDocument: document }),
    createElementNS: (_ns, tag) => Object.assign(fakeElement(tag), { ownerDocument: document }),
  };
  return document;
}

function fakeChart(doc) {
  return {
    element: doc.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    toX: (v) => v / 10,
    toY: (v) => 200 - v * 100,
    plot: { top: 24, left: 48, right: 312 },
  };
}

const parsePoints = (node) =>
  node
    .getAttribute('points')
    .split(' ')
    .map((pair) => pair.split(',').map(Number));

const load = async (name, id) => ({ ...(await readJson(`../../data/chapters/${name}.json`)), id });
const ch01 = await load('ch01', 'ch01');
const ch04 = await load('ch04', 'ch04');
const ch10 = await load('ch10', 'ch10');
const t = (key, o) => key + JSON.stringify(o?.params ?? {});

describe('point-axis historical mark', () => {
  test('ch01 point is a down-pointing triangle at (x, value) with no error line', () => {
    const doc = fakeDocument();
    const chart = fakeChart(doc);
    drawHistorical(chart, historicalPoints(ch01, 'enthusiast'));
    const groups = chart.element.descendants().filter((node) => node.getAttribute('data-historical'));
    assert.equal(groups.length, 1);
    const [group] = groups;
    assert.equal(group.getAttribute('data-historical'), 'rubensKurlbaum1901');
    assert.equal(group.getAttribute('data-axis'), 'point');
    assert.equal(group.children.length, 1);
    const tip = parsePoints(group.children[0])[2];
    assert.ok(Math.abs(tip[0] - 152.315) < 1e-9);
    assert.ok(Math.abs(tip[1] - (200 - 124.6)) < 1e-9);
  });

  test('ch04 has four x-axis marks', () => {
    const doc = fakeDocument();
    const chart = fakeChart(doc);
    const points = historicalPoints(ch04, 'researcher');
    assert.deepEqual(
      points.map((p) => p.id),
      ['angstromHAlpha', 'angstromHBeta', 'angstromHGamma', 'angstromHDelta'],
    );
    drawHistorical(chart, points);
    const groups = chart.element.descendants().filter((node) => node.getAttribute('data-historical'));
    assert.equal(groups.length, 4);
    assert.ok(groups.every((group) => group.getAttribute('data-axis') === 'x'));
  });

  test('an x mark flagged inside hangs from the plot top; an unflagged one points up to it', async () => {
    const ch06 = await load('ch06', 'ch06');
    const doc = fakeDocument();
    const chart = fakeChart(doc);
    drawHistorical(chart, historicalPoints(ch04, 'researcher').slice(0, 1));
    drawHistorical(chart, historicalPoints(ch06, 'enthusiast').slice(0, 1));
    const [inside, outside] = ['angstromHAlpha', 'compton1923'].map(
      (id) => chart.element.querySelector(`[data-historical="${id}"]`).children[0],
    );
    const [a, b, tip] = parsePoints(inside);
    assert.equal(a[1], chart.plot.top);
    assert.equal(b[1], chart.plot.top);
    assert.equal(tip[1], chart.plot.top + 10);
    assert.equal(parsePoints(outside)[2][1], chart.plot.top);
  });

  test('legends carry the axis of their point', async () => {
    const doc = fakeDocument('en');
    const [c01] = historicalLegends({ doc, t, chapter: ch01, points: ch01.historical.points, depth: 'enthusiast' });
    const [c04] = historicalLegends({ doc, t, chapter: ch04, points: ch04.historical.points, depth: 'researcher' });
    const [c10] = historicalLegends({ doc, t, chapter: ch10, points: ch10.historical.points, depth: 'enthusiast' });
    assert.equal(c01.getAttribute('data-axis'), 'point');
    assert.equal(c04.getAttribute('data-axis'), 'x');
    assert.equal(c10.getAttribute('data-axis'), 'y');
    assert.ok(c01.textContent.includes('"celsius":"1,250"'));
    assert.ok(c01.textContent.includes('"value":"1.246"'));
    assert.ok(c04.textContent.includes('"upper":"3"'));
    assert.ok(c04.textContent.includes('"value":"656.39"'));
  });

  test('theme draws the y-axis legend sample pointing left', async () => {
    const css = await readText('../../css/theme.css');
    assert.match(css, /\.legend-historical\[data-axis="y"\]::before\s*\{[^}]*clip-path/);
  });
});

describe('historical points need a chosen depth', () => {
  test('no depth shows no historical mark', () => {
    assert.deepEqual(historicalPoints(ch01, null), []);
    assert.deepEqual(historicalPoints(ch01, undefined), []);
  });

  test('enthusiast depth shows the chapter points', () => {
    assert.equal(historicalPoints(ch01, 'enthusiast'), ch01.historical.points);
  });
});
