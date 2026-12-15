import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../../index.html', import.meta.url), 'utf8');

test('#boot is the first element after <body>, before #app', () => {
  assert.match(html, /<body>\n<div id="boot">/);
  assert.ok(html.indexOf('id="boot"') < html.indexOf('<main id="app">'));
});

test('#boot carries the title and an accessible progressbar with three steps', () => {
  assert.ok(html.includes('<p id="boot-title" translate="no">quantum-pocket</p>'));
  assert.ok(html.includes('role="progressbar" aria-labelledby="boot-title"'));
  assert.equal(html.split('<span></span>').length - 1, 3);
});

test('the boot style block sits in <head> and covers leaving and reduced motion', () => {
  const head = html.slice(0, html.indexOf('</head>'));
  const style = head.slice(head.indexOf('<style>'));
  assert.ok(head.includes('<style>'));
  assert.ok(style.includes('#boot.leaving'));
  assert.ok(style.includes('@keyframes boot-step'));
  assert.ok(style.includes('@keyframes boot-appear'));
  assert.ok(style.includes('prefers-reduced-motion: reduce'));
  assert.ok(style.includes(":root[data-motion='reduce'] .boot-steps span"));
});

test('#boot carries the padding and .boot-header does not', () => {
  const boot = html.slice(html.indexOf('#boot {'), html.indexOf('}', html.indexOf('#boot {')));
  const header = html.slice(html.indexOf('.boot-header {'), html.indexOf('}', html.indexOf('.boot-header {')));
  assert.ok(boot.includes('padding: calc(env(safe-area-inset-top) + 16px)'));
  assert.ok(!header.includes('padding'));
});

test('index.html keeps exactly two script tags: import map and main.js', () => {
  assert.equal(html.split('<script').length - 1, 2);
});
