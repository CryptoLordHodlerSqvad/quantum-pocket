import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { actionBand } from '../../src/ui/chapter-actions.js';

const fakeDoc = {
  createElement(tagName) {
    return { tagName, className: '', children: [], append(...n) { this.children.push(...n); } };
  },
};

function body(source, header) {
  const start = source.indexOf(header);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') depth -= 1;
    if (depth === 0) return source.slice(open, i + 1);
  }
  return '';
}

test('actionBand wraps the action in a div.chapter-band', () => {
  const action = { id: 'chapter-action' };
  const band = actionBand(fakeDoc, action);
  assert.equal(band.tagName, 'div');
  assert.equal(band.className, 'chapter-band');
  assert.equal(band.children.length, 1);
  assert.equal(band.children[0], action);
});

test('chapter-band is sticky with a top border in css/chapter-header.css', async () => {
  const css = await readFile(new URL('../../css/chapter-header.css', import.meta.url), 'utf8');
  const rule = body(css, '.chapter-band {');
  assert.ok(rule.includes('position: sticky'));
  assert.ok(rule.includes('border-top: 1px solid var(--line)'));
});

test('show(next) resets the scroll of the chapter section', async () => {
  const src = await readFile(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
  assert.ok(body(src, 'function show(next)').includes('section.scrollTop = 0'));
});
