import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createGhost } from '../../src/ui/bench-ghost.js';

const root = new URL('../../', import.meta.url);
const benchCss = await readFile(new URL('css/bench.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

function fakeDoc() {
  const appended = [];
  const doc = {
    appended,
    body: { append: (node) => appended.push(node) },
    createElement: () => ({
      style: {},
      attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      remove() { this.removed = true; },
    }),
  };
  return doc;
}

test('createGhost appends a named, hidden ghost node', () => {
  const doc = fakeDoc();
  createGhost(doc, 'Cavity');
  assert.equal(doc.appended.length, 1);
  const [node] = doc.appended;
  assert.equal(node.className, 'bench-ghost');
  assert.equal(node.attributes['aria-hidden'], 'true');
  assert.equal(node.textContent, 'Cavity');
});

test('move places the ghost 56px above the finger', () => {
  const doc = fakeDoc();
  const ghost = createGhost(doc, 'Cavity');
  ghost.move(100, 200);
  const [node] = doc.appended;
  assert.equal(node.style.left, '100px');
  assert.equal(node.style.top, '144px');
});

test('remove detaches the ghost node', () => {
  const doc = fakeDoc();
  const ghost = createGhost(doc, 'Cavity');
  ghost.remove();
  assert.equal(doc.appended[0].removed, true);
});

test('.bench-ghost is fixed and ignores pointer events', () => {
  const body = ruleBody(benchCss, '.bench-ghost');
  assert.ok(body.includes('position: fixed'));
  assert.ok(body.includes('pointer-events: none'));
});

test('.bench-tool keeps a 4.5rem minimum height and disables text selection', () => {
  const body = ruleBody(benchCss, '.bench-tool');
  assert.ok(body.includes('min-height: 4.5rem'));
  assert.ok(body.includes('user-select: none'));
});
