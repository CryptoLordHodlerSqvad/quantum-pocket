import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (rel) => readFileSync(fileURLToPath(new URL(`../../${rel}`, import.meta.url)), 'utf8');

const board = read('src/ui/circuit-board.js');
const editor = read('src/ui/circuit-editor.js');
const css = read('css/circuit-editor.css');

function ruleBody(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing rule ${selector}`);
  return css.slice(start, css.indexOf('}', start));
}

test('board caption is visible and reads circuit.boardCaption', () => {
  assert.match(board, /el\(doc, 'caption', 'circuit-caption'\)/);
  assert.match(board, /t\('circuit\.boardCaption'\)/);
  assert.doesNotMatch(board, /visually-hidden/);
});

test('board table is named by circuit.board through aria-label', () => {
  assert.match(board, /table\.setAttribute\('aria-label', t\('circuit\.board'\)\)/);
});

test('state section is labelled by a visible h2 with circuit.stateView', () => {
  assert.match(editor, /el\(doc, 'h2', 'circuit-state-title'\)/);
  assert.match(editor, /stateTitle\.textContent = t\('circuit\.stateView'\)/);
  assert.match(editor, /setAttribute\('aria-labelledby', stateTitle\.id\)/);
  assert.doesNotMatch(editor, /aria-label', t\('circuit\.stateView'\)/);
});

test('editor has inline padding and a gap', () => {
  const body = ruleBody('.circuit-editor');
  assert.match(body, /padding-inline:/);
  assert.match(body, /gap: 0\.5rem/);
});

test('headers never break inside a word', () => {
  assert.match(ruleBody('.circuit-board th'), /overflow-wrap: normal/);
  assert.match(ruleBody('.circuit-board th'), /word-break: normal/);
  assert.doesNotMatch(ruleBody('.circuit-bundle-head'), /overflow-wrap: anywhere/);
});

test('lit cells keep a lasting outline outside the keyframes', () => {
  const outside = css.split('@keyframes')[0];
  assert.match(outside, /\.circuit-cell\.is-lit \{[^}]*outline: 2px dashed var\(--accent\)/);
});
