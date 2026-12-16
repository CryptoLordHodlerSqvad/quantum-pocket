import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { historicalLegends } from '../../src/ui/historical.js';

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
  };
}

function fakeDocument(lang = 'en') {
  const document = {
    documentElement: { lang },
    createElement: (tag) => Object.assign(fakeElement(tag), { ownerDocument: document }),
  };
  return document;
}

const load = async (name, id) => ({ ...(await readJson(`../../data/chapters/${name}.json`)), id });
const ch01 = await load('ch01', 'ch01');
const ch04 = await load('ch04', 'ch04');
const ch06 = await load('ch06', 'ch06');
const ch07 = await load('ch07', 'ch07');
const ch10 = await load('ch10', 'ch10');
const t = (key, o) => key + JSON.stringify(o?.params ?? {});

const count = (text, part) => text.split(part).length - 1;

describe('combined historical legends', () => {
  test('ch04 at researcher shows one legend naming the source once and listing four lines', () => {
    const doc = fakeDocument('en');
    const legends = historicalLegends({ doc, t, chapter: ch04, points: ch04.historical.points, depth: 'researcher' });
    assert.equal(legends.length, 1);
    const [legend] = legends;
    assert.ok(legend.textContent.startsWith('ch04.historicalAll'));
    assert.equal(count(legend.textContent, '"authors":"Balmer"'), 1);
    for (const value of ['656.39', '486.21', '434.13', '410.24']) {
      assert.ok(legend.textContent.includes(value));
    }
    assert.equal(count(legend.textContent, 'ch04.historicalLine'), 4);
    assert.equal(legend.getAttribute('data-axis'), 'x');
    assert.equal(legend.getAttribute('aria-hidden'), undefined);
  });

  test('single-point chapters keep one legend with their own key', () => {
    const doc = fakeDocument('en');
    for (const chapter of [ch01, ch06, ch07, ch10]) {
      const legends = historicalLegends({ doc, t, chapter, points: chapter.historical.points, depth: 'enthusiast' });
      assert.equal(legends.length, 1);
      assert.ok(legends[0].textContent.startsWith(`${chapter.id}.historical{`));
      assert.equal(legends[0].getAttribute('aria-hidden'), undefined);
    }
  });

  test('points with different sources keep one legend each', () => {
    const doc = fakeDocument('en');
    const [a, b] = ch04.historical.points;
    const chapter = { id: 'chX', historical: { points: [a, b] } };
    const other = { ...b, source: { ...b.source, authors: 'Rydberg' } };
    const legends = historicalLegends({ doc, t, chapter, points: [a, other], depth: 'researcher' });
    assert.equal(legends.length, 2);
    for (const legend of legends) {
      assert.equal(legend.getAttribute('aria-hidden'), undefined);
    }
  });
});
