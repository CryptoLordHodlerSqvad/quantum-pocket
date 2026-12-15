import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (relative) => readFileSync(new URL(relative, import.meta.url), 'utf8');

test('bench status is a single persistent live region', () => {
  const source = read('../../src/ui/chapter-bench.js');
  assert.equal(source.split('bench-status').length - 1, 1);
  assert.ok(!source.includes('function status('));
});

test('bench redraw replaces only the body, never the status node', () => {
  const source = read('../../src/ui/chapter-bench.js');
  assert.ok(source.includes('body.replaceChildren('));
  assert.ok(!source.includes('root.replaceChildren('));
});

test('bench tool has one base rule', () => {
  const css = read('../../css/bench.css');
  const selectorLines = css.split('\n').filter((line) => line.startsWith('.bench-tool {'));
  assert.equal(selectorLines.length, 1);
});
