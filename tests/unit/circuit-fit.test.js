import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../../css/circuit-editor.css', import.meta.url)), 'utf8');

function ruleBody(selector) {
  const bodies = [];
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    if (selectors.split(',').map((s) => s.trim()).includes(selector)) bodies.push(body);
  }
  assert.ok(bodies.length > 0, `missing rule ${selector}`);
  return bodies.join('\n');
}

test('board wrap is capped in svh and scrolls inside', () => {
  const body = ruleBody('.circuit-board-wrap');
  assert.match(body, /max-height: \d+(\.\d+)?svh/);
  assert.match(body, /overflow-y: auto/);
});

test('step column width uses min() with vw', () => {
  assert.match(ruleBody('.circuit-step'), /width: min\(.*vw\)/);
});

test('editor side padding uses min() with vw', () => {
  assert.match(ruleBody('.circuit-editor'), /padding-inline: max\(min\(.*vw\)/);
});

test('bundle cells and heads fill their column', () => {
  for (const selector of ['.circuit-bundle-cell', '.circuit-bundle-head']) {
    const body = ruleBody(selector);
    assert.match(body, /width: 100%/, selector);
    assert.match(body, /box-sizing: border-box/, selector);
  }
});
