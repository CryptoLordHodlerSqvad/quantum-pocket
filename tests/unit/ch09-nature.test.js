import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { measurements, judge } from '../../src/chapters/ch09.js';
import { hypothesisPath } from '../../src/chapters/ch09-track.js';
import { countRow, gapText, natureView, photoChamber, readingsList, verdictView } from '../../src/ui/ch09-nature.js';

globalThis.requestAnimationFrame ??= () => 0;

const read = (path) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));
const chapter = read('data/chapters/ch09.json');
const hypothesis = (id) => chapter.hypotheses.find((h) => h.id === id);
const positive = hypothesis('positive');
const electron = hypothesis('electron');
const proton = hypothesis('proton');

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

const doc = {
  documentElement: { lang: 'en-US' },
  defaultView: { innerHeight: 640 },
  createElementNS: (_ns, tag) => fakeElement(tag),
  createElement: (tag) => fakeElement(tag),
};

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.children) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

const byId = (node, id) => find(node, (n) => n.id === id);
const byLine = (node, name) => find(node, (n) => n.attributes['data-line'] === name);
const byClass = (node, cls) => find(node, (n) => n.className === cls);
const pointCount = (node) => node.attributes.points.split(' ').length;

function texts(node) {
  return [node.textContent, ...node.children.flatMap(texts)];
}

function verdictOf(chosen) {
  const { holds, worst } = judge(chapter, measurements(chapter), chosen.id);
  return { holds, ...worst };
}

test('photoChamber draws the hypothesis line and no ghost without one', () => {
  const chamber = photoChamber({ doc, chapter, chosen: positive, ghost: null });
  const line = byLine(chamber.element, 'hypothesis');
  assert.equal(line.attributes.class, 'curve-hypothesis');
  assert.equal(pointCount(line), hypothesisPath(chapter, 'positive').length);
  assert.equal(byLine(chamber.element, 'ghost'), null);
});

test('photoChamber draws the predicted length as a mark ghost on the upper circle', () => {
  const chamber = photoChamber({ doc, chapter, chosen: positive, ghost: { mark: { value: 2 } } });
  const ghost = byLine(chamber.element, 'ghost');
  assert.equal(ghost.attributes.class, 'curve-ghost mark');
  assert.equal(pointCount(ghost), 49);
});

test('photoChamber draws the other hypothesis as a ghost line', () => {
  const chamber = photoChamber({ doc, chapter, chosen: proton, ghost: electron });
  assert.equal(byLine(chamber.element, 'ghost').attributes.class, 'curve-ghost');
});

test('photoChamber draws no ghost for the same hypothesis as chosen', () => {
  const chamber = photoChamber({ doc, chapter, chosen: electron, ghost: electron });
  assert.equal(byLine(chamber.element, 'ghost'), null);
});

test('readingsList has one item per measurement with its text', () => {
  const list = readingsList(doc, t, measurements(chapter));
  assert.equal(list.id, 'ch09-readings');
  assert.deepEqual(
    list.children.map((li) => li.attributes['data-reading']),
    ['below', 'above', 'length'],
  );
  assert.deepEqual(
    list.children.map((li) => li.textContent),
    [
      'ch09.reading.below{"radius":"14.0"}',
      'ch09.reading.above{"radius":"5.0"}',
      'ch09.reading.length{"length":"5.0"}',
    ],
  );
});

test('countRow shows the measured count', () => {
  const row = countRow(doc, t, 2);
  assert.equal(row.id, 'chapter-count');
  assert.equal(row.textContent, 'ch09.measured{"count":2}');
});

test('natureView holds the count, the chamber, the readings, the legends and the live region', () => {
  const chamber = photoChamber({ doc, chapter, chosen: positive, ghost: { mark: { value: 2.5 } } });
  const view = natureView({
    doc,
    t,
    chamber,
    chosen: positive,
    ghost: { mark: { value: 2.5 } },
    shown: measurements(chapter).slice(0, 2),
  });
  assert.ok(byId(view, 'chapter-count'));
  assert.equal(find(view, (n) => n.attributes.id === 'ch09-chamber').tag, 'svg');
  assert.ok(byId(view, 'ch09-note'));
  assert.equal(byId(view, 'ch09-readings').children.length, 2);
  assert.equal(byClass(view, 'legend-hypothesis').textContent, 'ch09.drawn.positive{}');
  assert.equal(byClass(view, 'legend-ghost').textContent, 'ch09.ghostMark{"value":"2.5"}');
  assert.equal(byId(view, 'ch09-live').attributes['aria-live'], 'polite');
});

test('verdictView that holds shows the stamp, the wonder and the momenta, with no gap', () => {
  const chamber = photoChamber({ doc, chapter, chosen: positive, ghost: null });
  const node = verdictView({
    doc,
    t,
    chapter,
    chamber,
    chosen: positive,
    ghost: null,
    verdict: verdictOf(positive),
    depth: () => 'explorer',
  });
  assert.equal(byClass(node, 'chapter-stamp holds').textContent, 'chapter.holds{}');
  assert.ok(texts(node).includes('ch09.wonder{}'));
  assert.equal(
    byId(node, 'ch09-momenta').textContent,
    'ch09.momenta{"below":"63.0","above":"22.5"}',
  );
  assert.equal(byId(node, 'chapter-gap'), null);
});

test('verdictView for the electron shows the gap and its hint', () => {
  const chamber = photoChamber({ doc, chapter, chosen: electron, ghost: null });
  const node = verdictView({
    doc,
    t,
    chapter,
    chamber,
    chosen: electron,
    ghost: null,
    verdict: verdictOf(electron),
    depth: () => 'explorer',
  });
  assert.equal(
    byId(node, 'chapter-gap').textContent,
    'ch09.gap.electron{"above":"22.5","below":"63.0","gain":"40.5"}',
  );
  assert.ok(texts(node).includes('ch09.hint.electron{}'));
});

test('verdictView for the proton shows the range gap and its hint', () => {
  const chamber = photoChamber({ doc, chapter, chosen: proton, ghost: null });
  const verdict = verdictOf(proton);
  const node = verdictView({
    doc,
    t,
    chapter,
    chamber,
    chosen: proton,
    ghost: null,
    verdict,
    depth: () => 'explorer',
  });
  assert.equal(
    byId(node, 'chapter-gap').textContent,
    gapText(t, 'en-US', proton, verdict),
  );
  assert.equal(
    gapText(t, 'en-US', proton, verdict),
    'ch09.gap.proton{"kinetic":"0.27","range":"0.38","length":"5.0","times":"13"}',
  );
  assert.ok(texts(node).includes('ch09.hint.proton{}'));
});
