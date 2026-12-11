import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { clampLeft, createGhost } from '../../src/ui/bench-ghost.js';

const root = new URL('../../', import.meta.url);
const benchCss = await readFile(new URL('css/bench.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

function fakeDoc(clientWidth) {
  const appended = [];
  return {
    appended,
    documentElement: { clientWidth },
    body: { append: (node) => appended.push(node) },
    createElement: () => ({
      style: {},
      offsetWidth: 120,
      attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      remove() { this.removed = true; },
    }),
  };
}

test('clampLeft keeps the ghost inside the screen edges', () => {
  assert.equal(clampLeft(0, 120, 412), 68);
  assert.equal(clampLeft(200, 120, 412), 200);
  assert.equal(clampLeft(412, 120, 412), 344);
  assert.equal(clampLeft(68, 120, 412), 68);
});

test('clampLeft centres a ghost wider than the screen allows', () => {
  assert.equal(clampLeft(100, 500, 412), 206);
});

test('move clamps left and offsets top by the ghost height gap', () => {
  const doc = fakeDoc(412);
  const ghost = createGhost(doc, 'Cavity');
  ghost.move(0, 300);
  const [node] = doc.appended;
  assert.equal(node.style.left, '68px');
  assert.equal(node.style.top, '244px');
});

test('.bench-ghost stays on one light line and ellipsises long names', () => {
  const body = ruleBody(benchCss, '.bench-ghost');
  assert.ok(body.includes('white-space: nowrap'));
  assert.ok(body.includes('text-overflow: ellipsis'));
  assert.ok(body.includes('width: max-content'));
  assert.ok(body.includes('max-width: 60vw'));
});
