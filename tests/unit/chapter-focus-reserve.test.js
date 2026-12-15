import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { trackButtonHeight } from '../../src/ui/button-reserve.js';

const root = new URL('../../', import.meta.url);
const main = await readFile(new URL('src/main.js', root), 'utf8');
const css = await readFile(new URL('css/chapter-header.css', root), 'utf8');

test('main.js tracks the chapter action height after the screens object', () => {
  const call = "trackButtonHeight(document.getElementById('chapter-action'), document.getElementById('chapter'), ResizeObserver)";
  const at = main.indexOf(call);
  assert.ok(at > 0, 'chapter trackButtonHeight call not found');
  assert.ok(at > main.indexOf('const screens = {'));
});

test('#chapter scroll-padding-bottom reserves the measured action height', () => {
  const rule = css.match(/#chapter\s*\{([^}]*)\}/);
  assert.ok(rule, '#chapter rule not found');
  const padding = rule[1].match(/scroll-padding-bottom:\s*([^;]*);/);
  assert.ok(padding, 'scroll-padding-bottom not found');
  assert.ok(padding[1].includes('var(--main-action-h)'));
  assert.ok(padding[1].includes('env(safe-area-inset-bottom)'));
  assert.ok(!padding[1].includes('120px'));
});

test('trackButtonHeight writes the rounded-up button height on the root', () => {
  const writes = [];
  const button = { getBoundingClientRect: () => ({ height: 149.2 }) };
  const rootEl = { style: { setProperty: (name, value) => writes.push([name, value]) } };
  class FakeObserver {
    constructor(callback) { this.callback = callback; }
    observe() { this.callback(); }
  }
  trackButtonHeight(button, rootEl, FakeObserver);
  assert.deepEqual(writes, [['--main-action-h', '150px']]);
});
