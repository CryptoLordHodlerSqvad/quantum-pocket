import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setStyle, stageStyle } from '../../src/ui/screen-style.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('setStyle sets the data-style attribute and removes it for null or empty', () => {
  const node = { dataset: {} };
  setStyle(node, 'story');
  assert.equal(node.dataset.style, 'story');
  setStyle(node, null);
  assert.equal('style' in node.dataset, false);
  setStyle(node, 'story');
  setStyle(node, '');
  assert.equal('style' in node.dataset, false);
});

test('stageStyle maps read, hypotheses and history to story', () => {
  assert.equal(stageStyle('read'), 'story');
  assert.equal(stageStyle('hypotheses'), 'story');
  assert.equal(stageStyle('history'), 'story');
  assert.equal(stageStyle('bench'), 'lab');
  assert.equal(stageStyle('predict'), null);
  assert.equal(stageStyle('nature'), 'plate');
  assert.equal(stageStyle('verdict'), 'plate');
  assert.equal(stageStyle('explore'), 'plate');
  assert.equal(stageStyle('toString'), null);
  assert.equal(stageStyle(undefined), null);
});

test('home.js imports setStyle and sets the story style on the menu', () => {
  const source = read('../../src/ui/home.js');
  assert.match(source, /from '\.\/screen-style\.js'/);
  assert.ok(source.includes("setStyle(menu, 'story')"));
  assert.ok(source.includes('setStyle(menu, null)'));
});

test('chapter-screen.js sets the stage style and stays within 200 lines', () => {
  const source = read('../../src/ui/chapter-screen.js');
  assert.ok(source.includes('setStyle(section, stageStyle(stage))'));
  assert.ok(source.split('\n').length <= 199);
});
