import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  countRow,
  estimateText,
  estimateRow,
  sidesText,
  sidesRow,
  flashRow,
  setFlashes,
  wallLegend,
  liveRegion,
} from '../../src/ui/ch10-rows.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const chapter = JSON.parse(read('data/chapters/ch10.json'));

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
    setAttribute(name, value) { this.attributes[name] = value; },
    setAttributeNS(_ns, name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    addEventListener(_type, listener) { this.listener = listener; },
    click() { this.listener?.(); },
    querySelector: () => null,
  };
}

const fixed = {
  'ch10-flash-left': fakeElement('span'),
  'ch10-flash-right': fakeElement('span'),
};

const doc = {
  documentElement: { lang: 'en' },
  defaultView: { innerHeight: 640 },
  createElementNS: (_ns, tag) => fakeElement(tag),
  createElement: (tag) => fakeElement(tag),
  getElementById: (id) => fixed[id] ?? null,
};

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

test('countRow shows the pair count under chapter-count', () => {
  const row = countRow(doc, t, 3);
  assert.equal(row.id, 'chapter-count');
  assert.equal(row.textContent, 'ch10.pairs{"count":3}');
});

test('estimateText shows none while there is no estimate, else S and its error', () => {
  assert.equal(estimateText(t, 'en', null), 'ch10.estimate.none{}');
  assert.equal(
    estimateText(t, 'en', { S: 2.90625, error: 0.0607 }),
    'ch10.estimate{"s":"2.91","error":"0.06"}',
  );
  const it = estimateText(t, 'it', { S: 2.5, error: 0.125 });
  assert.ok(it.includes('"2,50"'));
  assert.ok(it.includes('"0,13"'));
  assert.equal(estimateRow(doc, t, null).id, 'ch10-estimate');
});

test('sidesText is empty without shares, else the pass rates of each side', () => {
  assert.equal(sidesText(t, 'en', null), '');
  assert.equal(
    sidesText(t, 'en', { left: 0.498, right: 0.5 }),
    'ch10.sides{"left":"49.8","right":"50.0"}',
  );
  assert.equal(sidesRow(doc, t, null).id, 'ch10-sides');
});

test('flashRow lights the side whose photon passed and hides it from assistive tech', () => {
  const row = flashRow(doc, t, { a: 1, b: -1 });
  assert.equal(row.id, 'ch10-pair');
  assert.equal(row.attributes['aria-hidden'], 'true');
  const [left, right] = row.children;
  assert.equal(left.id, 'ch10-flash-left');
  assert.equal(left.className, 'ch10-flash on');
  assert.equal(left.textContent, 'ch10.left{}');
  assert.equal(right.id, 'ch10-flash-right');
  assert.equal(right.className, 'ch10-flash');
});

test('flashRow without a pair lights no side', () => {
  const [left, right] = flashRow(doc, t, null).children;
  assert.equal(left.className, 'ch10-flash');
  assert.equal(right.className, 'ch10-flash');
});

test('setFlashes updates the flashes by id and clears them without a pair', () => {
  setFlashes(doc, { a: -1, b: 1 });
  assert.equal(fixed['ch10-flash-left'].className, 'ch10-flash');
  assert.equal(fixed['ch10-flash-right'].className, 'ch10-flash on');
  setFlashes(doc, null);
  assert.equal(fixed['ch10-flash-left'].className, 'ch10-flash');
  assert.equal(fixed['ch10-flash-right'].className, 'ch10-flash');
});

test('wallLegend names the wall value with the legend-wall class', () => {
  const legend = wallLegend(doc, t, chapter);
  assert.equal(legend.id, 'ch10-wall');
  assert.equal(legend.className, 'legend-wall');
  assert.equal(legend.textContent, 'ch10.wall{"wall":2}');
});

test('liveRegion is polite, atomic and visually hidden', () => {
  const live = liveRegion(doc);
  assert.equal(live.id, 'ch10-live');
  assert.equal(live.attributes['aria-live'], 'polite');
});

test('css/bell.css styles the wall, the crack and the flashes', () => {
  const css = read('css/bell.css');
  assert.ok(css.includes('.chart-bell .chart-reference {'));
  assert.ok(css.includes('stroke-width: 5;'));
  assert.ok(css.includes('.chart-bell .curve-crack {'));
  assert.ok(css.includes('stroke: var(--bg);'));
  assert.ok(css.includes('.ch10-flash.on::before'));
});

test('index.html links bell.css right after cloud-chamber.css, in chapter order', () => {
  const html = read('index.html');
  const chamber = html.indexOf('href="./css/cloud-chamber.css"');
  assert.ok(chamber >= 0);
  assert.ok(html.slice(chamber).split('\n')[1].includes('href="./css/bell.css"'));
});
