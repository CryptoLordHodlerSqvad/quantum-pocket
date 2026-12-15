import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  toSvg,
  pointsAttr,
  createChamber,
} from '../../src/ui/ch09-chamber.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const chapter = JSON.parse(read('data/chapters/ch09.json'));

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
    replaceChildren(...nodes) {
      for (const child of this.children) child.parent = null;
      this.children = [];
      this.append(...nodes);
    },
    remove() {
      const siblings = this.parent.children;
      siblings.splice(siblings.indexOf(this), 1);
    },
    querySelector(selector) {
      return find(this, (node) => matches(node, selector));
    },
  };
}

function matches(node, selector) {
  const dataLine = /^\[data-line="(.+)"\]$/.exec(selector);
  if (dataLine) return node.attributes['data-line'] === dataLine[1];
  return (node.attributes.class ?? '').split(' ').includes(selector.slice(1));
}

function find(node, predicate) {
  for (const child of node.children) {
    if (predicate(child)) return child;
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

function count(node, predicate) {
  return node.children.reduce(
    (sum, child) => sum + (predicate(child) ? 1 : 0) + count(child, predicate),
    0,
  );
}

const doc = {
  createElementNS(ns, tag) {
    assert.equal(ns, SVG_NS);
    return fakeNode(tag);
  },
};

const hasClass = (name) => (node) => (node.attributes.class ?? '').split(' ').includes(name);

test('toSvg maps centimetres with y up onto the 300 square', () => {
  assert.deepEqual(toSvg({ x: 0, y: 0 }), { x: 150, y: 150 });
  assert.deepEqual(toSvg({ x: -7.5, y: 7.5 }), { x: 0, y: 0 });
  const corner = toSvg({ x: 7, y: -0.3 });
  assert.ok(Math.abs(corner.x - 290) < 1e-9);
  assert.ok(Math.abs(corner.y - 156) < 1e-9);
});

test('pointsAttr joins the converted points with two decimals', () => {
  assert.equal(pointsAttr([{ x: 0, y: 0 }, { x: 1, y: 1 }]), '150.00,150.00 170.00,130.00');
});

test('the chamber svg is hidden from assistive technology and styled by class', () => {
  const { element } = createChamber(doc, chapter, { id: 'ch09-chamber' });
  assert.equal(element.attributes.id, 'ch09-chamber');
  assert.equal(element.attributes.class, 'ch09-view');
  assert.equal(element.attributes.viewBox, '0 0 300 300');
  assert.equal(element.attributes['aria-hidden'], 'true');
  assert.equal(element.attributes.focusable, 'false');
});

test('the clip circle and the chamber circle have the 14 cm radius', () => {
  const { element } = createChamber(doc, chapter, { id: 'ch09-chamber' });
  const clip = element.children.find((child) => child.tag === 'clipPath');
  assert.equal(clip.attributes.id, 'ch09-chamber-clip');
  assert.equal(clip.children[0].attributes.r, '140');
  assert.equal(find(element, hasClass('ch09-chamber')).attributes.r, '140');
});

test('the field has 29 crosses, two lines each', () => {
  const { element } = createChamber(doc, chapter, { id: 'ch09-chamber' });
  const field = find(element, hasClass('ch09-field'));
  assert.equal(field.children.length, 58);
  assert.ok(field.children.every((child) => child.tag === 'line'));
});

test('the plate is the 6 mm strip, clipped to the chamber', () => {
  const { element } = createChamber(doc, chapter, { id: 'ch09-chamber' });
  const plate = find(element, hasClass('ch09-plate'));
  assert.equal(plate.tag, 'rect');
  assert.equal(plate.attributes.x, '10');
  assert.equal(plate.attributes.y, '144');
  assert.equal(plate.attributes.width, '280');
  assert.equal(plate.attributes.height, '12');
  assert.equal(plate.attributes['clip-path'], 'url(#ch09-chamber-clip)');
});

test('without plate there is no plate rect', () => {
  const { element } = createChamber(doc, chapter, { id: 'x', plate: false });
  assert.equal(count(element, (node) => node.tag === 'rect'), 0);
});

test('drops replace the previous droplets', () => {
  const { element, drops } = createChamber(doc, chapter, { id: 'x' });
  drops([{ x: 0, y: 0 }, { x: 1, y: 2 }]);
  const group = find(element, hasClass('ch09-drops'));
  assert.equal(group.children.length, 2);
  assert.equal(group.children[1].attributes.class, 'ch09-drop');
  assert.equal(group.children[1].attributes.cx, '170');
  assert.equal(group.children[1].attributes.cy, '110');
  drops([{ x: 0, y: 0 }]);
  assert.equal(group.children.length, 1);
});

test('a named line is created once and then updated in place', () => {
  const { element, line } = createChamber(doc, chapter, { id: 'x' });
  line('hypothesis', [{ x: 0, y: 0 }], 'curve-hypothesis');
  const other = [{ x: 1, y: 1 }, { x: 2, y: 2 }];
  line('hypothesis', other, 'curve-ghost');
  const group = find(element, hasClass('ch09-lines'));
  assert.equal(group.children.length, 1);
  const node = find(element, (n) => n.attributes['data-line'] === 'hypothesis');
  assert.equal(node.attributes.points, pointsAttr(other));
  assert.equal(node.attributes.class, 'curve-ghost');
  line('ghost', other, 'curve-ghost');
  assert.equal(group.children.length, 2);
});

test('clearLines removes every named line', () => {
  const { element, line, clearLines } = createChamber(doc, chapter, { id: 'x' });
  line('hypothesis', [{ x: 0, y: 0 }], 'curve-hypothesis');
  clearLines();
  assert.equal(find(element, hasClass('ch09-lines')).children.length, 0);
});

test('css/cloud-chamber.css has the view, plate, drop and track rules', () => {
  const css = read('css/cloud-chamber.css');
  for (const selector of ['.ch09-view', '.ch09-plate', '.ch09-drop', '.ch09-track']) {
    assert.ok(css.includes(`${selector} {`), selector);
  }
});

test('index.html links cloud-chamber.css after diffraction.css', () => {
  const html = read('index.html');
  const diffraction = html.indexOf('./css/diffraction.css');
  assert.ok(diffraction >= 0);
  assert.ok(html.slice(diffraction).split('\n')[1].includes('./css/cloud-chamber.css'));
});

test('each field cross spans 0.36 cm, 7.2 SVG units', () => {
  const { element } = createChamber(doc, chapter, { id: 'x' });
  const field = find(element, hasClass('ch09-field'));
  const [first, second] = field.children;
  const expected = [
    [first, [26.4, 146.4, 33.6, 153.6]],
    [second, [26.4, 153.6, 33.6, 146.4]],
  ];
  for (const [node, [x1, y1, x2, y2]] of expected) {
    assert.ok(Math.abs(Number(node.attributes.x1) - x1) < 1e-9);
    assert.ok(Math.abs(Number(node.attributes.y1) - y1) < 1e-9);
    assert.ok(Math.abs(Number(node.attributes.x2) - x2) < 1e-9);
    assert.ok(Math.abs(Number(node.attributes.y2) - y2) < 1e-9);
  }
});

test('the droplets are drawn after the lines', () => {
  const { element } = createChamber(doc, chapter, { id: 'x' });
  const names = element.children.map((child) => child.attributes.class);
  assert.ok(names.indexOf('ch09-lines') < names.indexOf('ch09-drops'));
});

test('the explore note has padding inside its explore box', () => {
  const css = read('css/cloud-chamber.css');
  assert.ok(css.includes('#explore-box #ch09-explore-note { padding: 0 12px 8px;'));
});
