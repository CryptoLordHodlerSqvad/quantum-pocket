import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ringPoint, apparatus, createTracks } from '../../src/ui/ch03-tracks.js';

const root = new URL('../../', import.meta.url);
const [scatterCss, indexHtml, chartSource] = await Promise.all([
  readFile(new URL('css/scatter.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('src/ui/chart.js', root), 'utf8'),
]);

const SVG_NS = 'http://www.w3.org/2000/svg';

function fakeNode(tag) {
  return {
    tag,
    attributes: {},
    children: [],
    parent: null,
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    append(...nodes) {
      for (const node of nodes) {
        node.parent = this;
        this.children.push(node);
      }
    },
    remove() {
      const siblings = this.parent.children;
      siblings.splice(siblings.indexOf(this), 1);
    },
  };
}

function groupOf(tracks, className) {
  return tracks.element.children.find((child) => child.attributes.class === className);
}

const doc = {
  createElementNS(ns, tag) {
    assert.equal(ns, SVG_NS);
    return fakeNode(tag);
  },
};

test('ringPoint puts deflections on the circle, above or below the beam', () => {
  assert.deepEqual(ringPoint(0, 1), { x: 190, y: 75 });
  const up = ringPoint(Math.PI / 2, 1);
  assert.ok(Math.abs(up.x - 130) < 1e-9);
  assert.ok(Math.abs(up.y - 15) < 1e-9);
  assert.ok(Math.abs(ringPoint(Math.PI / 2, -1).y - 135) < 1e-9);
});

test('the apparatus is hidden from assistive technology and has three parts', () => {
  const svg = apparatus(doc, 'x');
  assert.equal(svg.attributes['aria-hidden'], 'true');
  assert.equal(svg.attributes.viewBox, '0 0 240 150');
  assert.deepEqual(
    svg.children.map((child) => child.attributes.class),
    ['ch03-ring', 'ch03-source', 'ch03-foil'],
  );
});

test('only the last 20 thin tracks stay while every dot stays', () => {
  const tracks = createTracks(doc);
  for (let i = 0; i <= 24; i += 1) tracks.alpha(i, 0.01 * i);
  assert.deepEqual(tracks.state(), { thin: 20, back: 0, dots: 25 });
  assert.equal(groupOf(tracks, 'ch03-thin').children.length, 20);
});

test('a back track stays as an accent track with its dot', () => {
  const tracks = createTracks(doc);
  for (let i = 0; i <= 24; i += 1) tracks.alpha(i, 0.01 * i);
  tracks.back(3, 2);
  assert.deepEqual(tracks.state(), { thin: 20, back: 1, dots: 26 });
  const [backTrack] = groupOf(tracks, 'ch03-back').children;
  assert.equal(backTrack.attributes.class, 'ch03-track back flash');
});

test('a thin track ends on the ring at its angle', () => {
  const tracks = createTracks(doc);
  tracks.alpha(1, 0);
  const [track] = groupOf(tracks, 'ch03-thin').children;
  assert.equal(track.attributes.points, '14,75 130,75 190.0,75.0');
});

test('scatter.css turns the flash off under reduced motion', () => {
  assert.ok(scatterCss.includes(":root[data-motion='reduce'] .ch03-track.flash { animation: none; }"));
});

test('index.html links scatter.css', () => {
  assert.ok(indexHtml.includes('<link rel="stylesheet" href="./css/scatter.css">'));
});

test('svgElement is exported from chart.js', () => {
  assert.ok(chartSource.includes('export function svgElement('));
});
