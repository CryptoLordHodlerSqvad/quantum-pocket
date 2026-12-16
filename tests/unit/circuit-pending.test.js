import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

const board = read('../../src/ui/circuit-board.js');
const css = read('../../css/circuit-editor.css');

test('the pending control cell shows a visible dot', () => {
  assert.match(board, /pending \? '●' : glyph\(t, gate, col\)/);
});

test('the pending control cell is named as control of the piece in hand', () => {
  assert.match(board, /t\('circuit\.control', \{ params: \{ piece: pieceName\(t, state\.pending\.piece\) \} \}\)/);
});

test('the pending control cell has a solid accent border in the stylesheet', () => {
  const rule = css.match(/\.circuit-cell\.is-pending \{([^}]*)\}/);
  assert.ok(rule, 'missing .circuit-cell.is-pending rule');
  assert.match(rule[1], /border: 3px solid var\(--accent\)/);
  assert.match(rule[1], /font-size: var\(--fs-xl\)/);
  assert.match(rule[1], /font-weight: 700/);
});
