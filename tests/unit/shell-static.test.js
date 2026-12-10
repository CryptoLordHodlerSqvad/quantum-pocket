import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const html = await readFile(new URL('index.html', root), 'utf8');
const css = await readFile(new URL('css/base.css', root), 'utf8');

test('index.html has one import map resolving three to the vendored module', async () => {
  const maps = html.match(/type="importmap"/g) ?? [];
  assert.equal(maps.length, 1);
  const block = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(block, 'import map block not found');
  const map = JSON.parse(block[1]);
  assert.equal(map.imports.three, './vendor/three-0.187.0/three.module.js');
  await access(new URL(map.imports.three.slice(2), root));
});

function urlValues() {
  return [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((m) => m[1]);
}

test('every src and href in index.html starts with ./', () => {
  const icon = '<link rel="icon" href="data:,">';
  assert.ok(html.includes(icon), 'empty icon link not found');
  const values = urlValues();
  values.splice(values.indexOf('data:,'), 1);
  assert.ok(values.length > 0);
  for (const value of values) {
    assert.ok(value.startsWith('./'), `not relative: ${value}`);
  }
});

test('the only data: URI in index.html is the empty icon', () => {
  const dataUris = urlValues().filter((value) => value.startsWith('data:'));
  assert.deepEqual(dataUris, ['data:,']);
});

test('viewport meta uses viewport-fit=cover', () => {
  const meta = html.match(/<meta name="viewport" content="([^"]*)"/);
  assert.ok(meta, 'viewport meta not found');
  assert.match(meta[1], /viewport-fit=cover/);
});

test('base.css uses svh units, safe-area insets and scroll-padding-bottom', () => {
  assert.ok(css.includes('100svh'));
  assert.ok(css.includes('env(safe-area-inset-bottom)'));
  assert.ok(css.includes('scroll-padding-bottom'));
});

test('touch-action: none appears once, inside the .lab-open #scene rule', () => {
  const occurrences = css.split('touch-action: none').length - 1;
  assert.equal(occurrences, 1);
  const sceneRule = css.match(/\.lab-open #scene\s*\{([^}]*)\}/);
  assert.ok(sceneRule, '.lab-open #scene rule not found');
  assert.ok(sceneRule[1].includes('touch-action: none'));
});

test('vendored three.js VERSION is 0.187.0', async () => {
  const version = await readFile(new URL('vendor/three-0.187.0/VERSION', root), 'utf8');
  assert.equal(version.trim(), '0.187.0');
});

test('#scene height leaves room for the main action button', () => {
  const sceneRule = css.match(/#scene\s*\{([^}]*)\}/);
  assert.ok(sceneRule, '#scene rule not found');
  const height = sceneRule[1].match(/height:\s*([^;]*);/);
  assert.ok(height, '#scene height not found');
  assert.ok(height[1].includes('100svh'));
  assert.ok(height[1].includes('var(--top-chrome)'));
  assert.ok(height[1].includes('var(--bottom-chrome)'));
});

test('base.css never hides overflow on the x axis', () => {
  assert.ok(!css.includes('overflow-x'));
});

test('#main-action grows with its text and keeps side safe areas', () => {
  const actionRule = css.match(/#main-action\s*\{([^}]*)\}/);
  assert.ok(actionRule, '#main-action rule not found');
  assert.ok(actionRule[1].includes('min-height: var(--main-action-min)'));
  assert.ok(!/(^|[\s;])height:/.test(actionRule[1]));
  assert.ok(actionRule[1].includes('font: inherit'));
  assert.ok(actionRule[1].includes('safe-area-inset-left'));
});

test('the canvas is hidden from assistive technology', () => {
  assert.match(html, /<canvas id="scene"[^>]*aria-hidden="true"/);
});

test('--bottom-chrome is defined once in base.css', () => {
  const definitions = css.split('--bottom-chrome:').length - 1;
  assert.equal(definitions, 1);
});

test('#main-action minimum does not read the measured --main-action-h', () => {
  const actionRule = css.match(/#main-action\s*\{([^}]*)\}/);
  assert.ok(actionRule, '#main-action rule not found');
  assert.ok(!actionRule[1].includes('var(--main-action-h)'));
});

test('index.html links the manifest with a ./ path', () => {
  assert.match(html, /<link rel="manifest" href="\.\/manifest\.webmanifest">/);
});
