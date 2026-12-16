import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILES = ['../../src/ui/circuit-board.js', '../../src/ui/circuit-drawer.js'];

const sources = FILES.map((path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));
const all = sources.join('\n');

test('circuit DOM files never write HTML strings', () => {
  for (const source of sources) {
    assert.doesNotMatch(source, /innerHTML|insertAdjacentHTML/);
  }
});

test('every button built by circuit DOM files is type button', () => {
  for (const source of sources) {
    assert.match(source, /\.type = 'button'/);
  }
});

test('circuit DOM uses aria-disabled and never the disabled attribute', () => {
  assert.match(all, /aria-disabled/);
  assert.doesNotMatch(all, /['"]disabled['"]/);
  assert.doesNotMatch(all, /\.disabled\b/);
});

test('circuit DOM sets data-focus on every interactive kind', () => {
  for (const key of ['cell-', 'bundle-', 'bundle-back', 'piece-', "'undo'", "'redo'", "'remove'", "'move'"]) {
    assert.ok(all.includes(key), `missing data-focus for ${key}`);
  }
});
