import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const benchCss = await readFile(new URL('css/bench.css', root), 'utf8');

function ruleBody(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = css.match(new RegExp(`(?:^|[\\s,}])${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(rule, `${selector} rule not found`);
  return rule[1];
}

test('.bench-view covers the stage and lets taps through except on buttons', () => {
  const body = ruleBody(benchCss, '.bench-view');
  assert.ok(body.includes('pointer-events: none'));
  assert.ok(body.includes('inset: 0'));
});

test('.bench-view-btn is a 48px opaque button that takes pointer events', () => {
  const body = ruleBody(benchCss, '.bench-view-btn');
  assert.ok(body.includes('width: 48px'));
  assert.ok(body.includes('height: 48px'));
  assert.ok(body.includes('pointer-events: auto'));
  assert.ok(body.includes('background: var(--bg)'));
});

test('hidden view buttons are not displayed', () => {
  assert.ok(ruleBody(benchCss, '.bench-view-btn[hidden]').includes('display: none'));
});

test('turn left sits above the zoom out button in the left column', () => {
  const body = ruleBody(benchCss, '.bench-turn-left');
  assert.ok(body.includes('bottom: 60px'));
  assert.ok(body.includes('left: 4px'));
});

test('zoom in sits in the right column at the bottom edge', () => {
  const body = ruleBody(benchCss, '.bench-zoom-in');
  assert.ok(body.includes('right: 4px'));
  assert.ok(body.includes('bottom: 4px'));
});

test('disabled view buttons use a dashed border and keep it when pressed', () => {
  const body = ruleBody(benchCss, ".bench-view-btn[aria-disabled='true']:active");
  assert.ok(benchCss.includes(".bench-view-btn[aria-disabled='true'], .bench-view-btn[aria-disabled='true']:active {"));
  assert.ok(body.includes('border: 2px dashed var(--line)'));
});

test('reset stays centred at the bottom of the stage', () => {
  assert.ok(ruleBody(benchCss, '.bench-reset').includes('left: 50%'));
});
