import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BENCH_TOKENS, readPalette } from '../../src/render/bench-palette.js';

const root = new URL('../../', import.meta.url);
const envCss = await readFile(new URL('css/environments.css', root), 'utf8');
const benchSource = await readFile(new URL('src/render/bench-scene.js', root), 'utf8');
const stageSource = await readFile(new URL('src/ui/bench-stage.js', root), 'utf8');

const ROLES = ['body', 'metal', 'detail', 'table', 'ghost', 'lit'];
const CHECKED_ROLES = ['body', 'metal', 'ghost', 'lit'];
const MIN_CONTRAST = 3;
const DARK_MEDIA = '@media (prefers-color-scheme: dark)';

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function declarations(block) {
  const map = {};
  for (const [, name, value] of block.matchAll(/(--[\w-]+):\s*([^;]+);/g)) map[name] = value.trim();
  return map;
}

function envBlock(css, env) {
  const rule = css.match(new RegExp(`\\[data-style='${env}'\\]\\s*\\{([^}]*)\\}`));
  return rule ? rule[1] : '';
}

const darkStart = envCss.indexOf(DARK_MEDIA);
const lightCss = envCss.slice(0, darkStart);
const darkCss = envCss.slice(darkStart);

function labTokens() {
  const light = declarations(envBlock(lightCss, 'lab'));
  const dark = { ...light, ...declarations(envBlock(darkCss, 'lab')) };
  return { light, dark };
}

test('readPalette trims every token value and gives every role', () => {
  const palette = readPalette(() => ' #abc ');
  assert.deepEqual(Object.keys(palette).sort(), [...ROLES].sort());
  for (const role of ROLES) assert.equal(palette[role], '#abc');
});

test('BENCH_TOKENS has exactly the six bench roles', () => {
  assert.deepEqual(Object.keys(BENCH_TOKENS).sort(), [...ROLES].sort());
});

for (const scheme of ['light', 'dark']) {
  test(`lab ${scheme}: bench roles reach 3:1 against the ground`, () => {
    const colours = labTokens()[scheme];
    for (const role of CHECKED_ROLES) {
      const ratio = contrast(colours[BENCH_TOKENS[role]], colours['--bg']);
      assert.ok(
        ratio >= MIN_CONTRAST,
        `${scheme} ${role} (${BENCH_TOKENS[role]}) on --bg is ${ratio.toFixed(2)}:1, needs ${MIN_CONTRAST}:1`,
      );
    }
  });
}

test('bench scene takes its colours from the palette, not literals', () => {
  assert.ok(!benchSource.includes('setAccent'));
  assert.ok(!benchSource.includes('setBackground'));
  assert.ok(!benchSource.includes('0x'));
});

test('bench stage pushes the palette on theme change and resize', () => {
  assert.ok(stageSource.includes('setPalette(palette())'));
  assert.ok(stageSource.includes("addEventListener('change'"));
});
