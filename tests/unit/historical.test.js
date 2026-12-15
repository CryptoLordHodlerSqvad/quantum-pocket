import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { drawHistorical, historicalLegends, historicalPoints } from '../../src/ui/historical.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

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
    toX: (v) => v * 2,
    toY: (v) => 100 - v,
    plot: { top: 24, left: 48, right: 312 },
  };
}

const parsePoints = (node) =>
  node
    .getAttribute('points')
    .split(' ')
    .map((pair) => pair.split(',').map(Number));

const load = async (name, id) => ({ ...(await readJson(`../../data/chapters/${name}.json`)), id });
const ch06 = await load('ch06', 'ch06');
const ch07 = await load('ch07', 'ch07');
const ch10 = await load('ch10', 'ch10');
const t = (key, o) => key + JSON.stringify(o?.params ?? {});

describe('historical marks', () => {
  test('explorer shows no historical point; enthusiast and researcher show the data', () => {
    for (const chapter of [ch06, ch07, ch10]) {
      assert.deepEqual(historicalPoints(chapter, 'explorer'), []);
      assert.deepEqual(historicalPoints(chapter, 'enthusiast'), chapter.historical.points);
      assert.deepEqual(historicalPoints(chapter, 'researcher'), chapter.historical.points);
    }
  });

  test('an x-axis mark is a down-pointing triangle with its tip on the plot top', () => {
    const doc = fakeDocument();
    const chart = fakeChart(doc);
    drawHistorical(chart, historicalPoints(ch06, 'enthusiast'));
    const group = chart.element.querySelector('[data-historical="compton1923"]');
    assert.equal(group.getAttribute('data-value'), '73');
    const [polygon] = group.children;
    const tip = parsePoints(polygon)[2];
    assert.equal(tip[0], 146);
    assert.equal(tip[1], 24);
    assert.equal(group.children.length, 1);
  });

  test('a y-axis mark sits on the left edge and carries its error bar', () => {
    const doc = fakeDocument();
    const chart = fakeChart(doc);
    drawHistorical(chart, historicalPoints(ch10, 'enthusiast'));
    const group = chart.element.querySelector('[data-historical="aspect1982"]');
    const [polygon, error] = group.children;
    const tip = parsePoints(polygon)[0];
    assert.ok(Math.abs(tip[0] - 48) < 1e-9);
    assert.ok(Math.abs(tip[1] - (100 - 2.697)) < 1e-9);
    assert.ok(Math.abs(Number(error.getAttribute('x1')) - 53) < 1e-9);
    assert.ok(Math.abs(Number(error.getAttribute('y1')) - (100 - 2.682)) < 1e-9);
    assert.ok(Math.abs(Number(error.getAttribute('y2')) - (100 - 2.712)) < 1e-9);
    assert.equal(error.getAttribute('class'), 'chart-historical-error');
  });

  test('drawing twice leaves one group per id, never a chart-point', () => {
    const doc = fakeDocument();
    const chart = fakeChart(doc);
    const points = historicalPoints(ch10, 'researcher');
    drawHistorical(chart, points);
    drawHistorical(chart, points);
    const groups = chart.element.descendants().filter((node) => node.getAttribute('data-historical'));
    assert.equal(groups.length, points.length);
    assert.equal(chart.element.descendants().some((node) => node.getAttribute('class') === 'chart-point'), false);
  });
});

describe('historical legends', () => {
  test('ch10 legend carries value, error and year', () => {
    const doc = fakeDocument('en');
    const [legend] = historicalLegends({ doc, t, chapter: ch10, points: ch10.historical.points, depth: 'enthusiast' });
    assert.equal(legend.tag, 'p');
    assert.equal(legend.className, 'legend-historical');
    assert.ok(legend.textContent.startsWith('ch10.historical'));
    assert.ok(legend.textContent.includes('"value":"2.697"'));
    assert.ok(legend.textContent.includes('"error":"0.015"'));
    assert.ok(legend.textContent.includes('"year":"1982"'));
  });

  test('ch06 legend names the angle and ch07 legend names the voltage', () => {
    const doc = fakeDocument('en');
    const [c06] = historicalLegends({ doc, t, chapter: ch06, points: ch06.historical.points, depth: 'researcher' });
    const [c07] = historicalLegends({ doc, t, chapter: ch07, points: ch07.historical.points, depth: 'researcher' });
    assert.ok(c06.textContent.includes('"angle":"90"'));
    assert.ok(c07.textContent.includes('"voltage":"54"'));
  });
});
