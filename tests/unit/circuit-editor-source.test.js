import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const editor = readFileSync('src/ui/circuit-editor.js', 'utf8');
const store = readFileSync('src/ui/circuit-store.js', 'utf8');
const css = readFileSync('css/circuit-editor.css', 'utf8');

test('the editor has exactly one aria-live region and loads and saves through the store', () => {
  assert.equal(editor.match(/aria-live/g).length, 1);
  assert.match(editor, /import \{ loadCircuit, saveCircuit \} from '\.\/circuit-store\.js'/);
});

test('the store uses the serial parser and writer', () => {
  assert.match(store, /parseCircuit/);
  assert.match(store, /serializeCircuit/);
});

test('the editor never writes HTML strings', () => {
  assert.doesNotMatch(editor, /innerHTML/);
});

test('the released game does not reach the circuit editor', () => {
  for (const file of ['index.html', 'src/main.js', 'src/ui/home.js']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /circuit-editor/, file);
  }
});

test('every circuit-editor keyframe has a reduce rule and the stylesheet has no hex colour', () => {
  const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1]);
  assert.ok(names.length > 0);
  for (const name of names) {
    assert.match(css, new RegExp(`:root\\[data-motion='reduce'\\][^{]*\\{[^}]*${name}|${name}[^}]*\\}`));
    assert.match(css, new RegExp(`:root\\[data-motion='reduce'\\][^}]*animation: none`));
  }
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
});
