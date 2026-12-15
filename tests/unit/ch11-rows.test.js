import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  countRow,
  clickRow,
  setClicks,
  traceLegend,
  estimateText,
  estimateRow,
  liveRegion,
} from '../../src/ui/ch11-rows.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    style: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    querySelector: () => null,
  };
}

const fixed = { 'ch11-d1': fakeElement('span'), 'ch11-d2': fakeElement('span') };
fixed['ch11-d1'].id = 'ch11-d1';
fixed['ch11-d2'].id = 'ch11-d2';

const doc = {
  documentElement: { lang: 'en' },
  createElement: (tag) => fakeElement(tag),
  getElementById: (id) => fixed[id] ?? null,
};

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

test('countRow shows the photon count', () => {
  const row = countRow(doc, t, 3);
  assert.equal(row.id, 'chapter-count');
  assert.equal(row.textContent, 'ch11.photons{"count":3}');
});

test('clickRow lights the detector that fired last', () => {
  const row = clickRow(doc, t, { d1: 12, d2: 3 }, 1);
  assert.equal(row.id, 'ch11-clicks');
  const [d1, d2] = row.children;
  assert.equal(d1.id, 'ch11-d1');
  assert.equal(d1.className, 'ch11-cell on');
  assert.equal(d1.textContent, 'ch11.clicks{"n":1,"count":12}');
  assert.equal(d2.id, 'ch11-d2');
  assert.equal(d2.className, 'ch11-cell');
  assert.equal(d2.textContent, 'ch11.clicks{"n":2,"count":3}');
});

test('clickRow with no last photon lights no cell', () => {
  const [d1, d2] = clickRow(doc, t, { d1: 1, d2: 1 }, null).children;
  assert.equal(d1.className, 'ch11-cell');
  assert.equal(d2.className, 'ch11-cell');
});

test('setClicks updates the cells by id', () => {
  setClicks(doc, t, { d1: 5, d2: 7 }, 2);
  assert.equal(fixed['ch11-d1'].className, 'ch11-cell');
  assert.equal(fixed['ch11-d1'].textContent, 'ch11.clicks{"n":1,"count":5}');
  assert.equal(fixed['ch11-d2'].className, 'ch11-cell on');
  assert.equal(fixed['ch11-d2'].textContent, 'ch11.clicks{"n":2,"count":7}');
});

test('traceLegend lists one line per detector', () => {
  const list = traceLegend(doc, t);
  assert.equal(list.id, 'ch11-traces');
  const [one, two] = list.children;
  assert.equal(one.className, 'ch11-trace-1');
  assert.equal(one.textContent, 'ch11.detector{"n":1}');
  assert.equal(two.className, 'ch11-trace-2');
  assert.equal(two.textContent, 'ch11.detector{"n":2}');
});

test('estimateText formats the visibility with two decimals in each language', () => {
  const estimate = { V: 0.7071, error: 0.0255 };
  assert.equal(estimateText(t, 'en', estimate), 'ch11.estimate{"v":"0.71","error":"0.03"}');
  assert.ok(estimateText(t, 'it', estimate).includes('"0,71"'));
});

test('estimateRow and liveRegion carry their ids and aria attributes', () => {
  const row = estimateRow(doc, t, { V: 0.7071, error: 0.0255 });
  assert.equal(row.id, 'ch11-estimate');
  assert.equal(row.textContent, 'ch11.estimate{"v":"0.71","error":"0.03"}');
  const live = liveRegion(doc);
  assert.equal(live.id, 'ch11-live');
  assert.equal(live.attributes['aria-live'], 'polite');
});

test('css/interferometer.css has the trace, cell and legend rules', () => {
  const css = read('css/interferometer.css');
  assert.ok(css.includes('.chart-clicks .curve-trace.d2 {'));
  assert.ok(css.includes('.ch11-cell.on::before {'));
  assert.ok(css.includes('#ch11-traces li.ch11-trace-2::before {'));
});

test('index.html links interferometer.css after orbitals.css', () => {
  const html = read('index.html');
  const orbitals = html.indexOf('href="./css/orbitals.css"');
  assert.ok(orbitals >= 0);
  assert.ok(html.slice(orbitals).split('\n')[1].includes('href="./css/interferometer.css"'));
});
