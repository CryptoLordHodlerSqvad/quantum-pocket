import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('main passes replace to the chapter screen', () => {
  assert.ok(read('src/main.js').includes('replace: (state) => route.replace(state)'));
});

test('replay rewinds the run history before restarting', () => {
  const source = read('src/ui/chapter-screen.js');
  const body = source.slice(source.indexOf('function replay()'), source.indexOf('function restart()'));
  assert.ok(body.includes('history.go(-pushed)'));
  assert.ok(!body.includes("goTo('read')"));
});

test('restart resets the count and replaces the entry at read', () => {
  const source = read('src/ui/chapter-screen.js');
  const body = source.slice(source.indexOf('function restart()'), source.indexOf('function render()'));
  assert.ok(body.includes('pushed = 0'));
  assert.ok(body.includes("replace({ screen: 'chapter', stage: 'read' })"));
  assert.ok(body.includes("show('read')"));
});

test('navigate finishes a pending restart first', () => {
  const source = read('src/ui/chapter-screen.js');
  const body = source.slice(source.indexOf('navigate(state) {'), source.indexOf('state() {'));
  assert.ok(body.includes('navigate(state) {\n      if (restarting) return restart();'));
});
