import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { kind } from '../../src/chapters/ch02.js';

const root = new URL('../../', import.meta.url);
const [source, photoCss, indexHtml, chapterData] = await Promise.all([
  readFile(new URL('src/ui/ch02-nature.js', root), 'utf8'),
  readFile(new URL('css/photo.css', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('data/chapters/ch02.json', root), 'utf8'),
]);

const ch02 = JSON.parse(chapterData);

test('the nature views are exported', () => {
  for (const name of ['lightChart', 'showLight', 'lightRow', 'natureView', 'verdictView', 'hasCurve']) {
    assert.ok(source.includes(`export function ${name}`), name);
  }
});

test('the module uses the ch02 kind and never imports chapter 1', () => {
  assert.ok(source.includes('kindOf'));
  assert.ok(!source.includes("'../chapters/ch01.js'"));
});

test('the miss marker and gap key are spelled as the data expects', () => {
  assert.ok(source.includes("'chart-miss'"));
  assert.ok(!source.includes('chapter-miss'));
  assert.ok(source.includes("'ch02.gap'"));
});

test('the live region is created once', () => {
  assert.equal(source.match(/aria-live/g).length, 1);
});

test('photo.css colours the three lights', () => {
  assert.ok(photoCss.includes('[data-light="red"]') && photoCss.includes('#d7263d'));
  assert.ok(photoCss.includes('[data-light="green"]') && photoCss.includes('#2e9e44'));
  assert.ok(photoCss.includes('[data-light="violet"]') && photoCss.includes('#7b3fe4'));
});

test('index.html links photo.css', () => {
  assert.ok(indexHtml.includes('<link rel="stylesheet" href="./css/photo.css">'));
});

test('the wave has no hypothesis curve, so no hypothesis legend', () => {
  assert.equal(kind.curve(ch02, 'wave').length, 0);
  assert.ok(kind.curve(ch02, 'einstein').length > 0);
});
