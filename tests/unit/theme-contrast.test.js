import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const envCss = await readFile(new URL('css/environments.css', root), 'utf8');

const ENVS = ['story', 'lab', 'plate', 'notes'];
const CORE = ['--bg', '--surface', '--text', '--text-2', '--line', '--accent', '--on-accent', '--yes', '--no', '--grid', '--grid-size', '--shade'];
const DARK_MEDIA = '@media (prefers-color-scheme: dark)';

const PAIRS = [
  ['--text', '--bg', 4.5],
  ['--text', '--surface', 4.5],
  ['--text-2', '--bg', 4.5],
  ['--text-2', '--surface', 4.5],
  ['--accent', '--bg', 4.5],
  ['--accent', '--surface', 4.5],
  ['--on-accent', '--accent', 4.5],
  ['--yes', '--bg', 4.5],
  ['--yes', '--surface', 4.5],
  ['--no', '--bg', 4.5],
  ['--no', '--surface', 4.5],
  ['--line', '--bg', 3],
  ['--line', '--surface', 3],
  ['--mark', '--bg', 3],
  ['--text', '--tab', 4.5],
  ['--text', '--glass', 4.5],
  ['--text', '--glass-2', 4.5],
  ['--text-2', '--glass', 4.5],
  ['--text-2', '--glass-2', 4.5],
  ['--accent', '--glass', 4.5],
  ['--accent', '--glass-2', 4.5],
  ['--yes', '--glass', 4.5],
  ['--no', '--glass', 4.5],
  ['--yes', '--glass-2', 4.5],
  ['--no', '--glass-2', 4.5],
  ['--line', '--glass', 3],
  ['--line', '--glass-2', 3],
];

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

function palette(env) {
  const light = declarations(envBlock(lightCss, env));
  const dark = { ...light, ...declarations(envBlock(darkCss, env)) };
  return { light, dark };
}

test('the positive control gives the expected contrast ratios', () => {
  assert.ok(Math.abs(contrast('#000000', '#ffffff') - 21) < 1e-9);
  assert.ok(contrast('#777777', '#ffffff') < 4.5);
  assert.ok(contrast('#767676', '#ffffff') >= 4.5);
});

test('the parser finds exactly the four environments', () => {
  const found = [...new Set([...envCss.matchAll(/\[data-style='(\w+)'\]/g)].map((m) => m[1]))];
  assert.deepEqual(found.sort(), [...ENVS].sort());
});

for (const env of ENVS) {
  test(`${env} defines every core token, light and dark`, () => {
    const { light, dark } = palette(env);
    for (const scheme of [light, dark]) {
      for (const token of CORE) assert.ok(token in scheme, `${env} lacks ${token}`);
    }
  });
}

for (const env of ENVS) {
  for (const scheme of ['light', 'dark']) {
    test(`${env} ${scheme}`, () => {
      const colours = palette(env)[scheme];
      for (const [fg, bg, min] of PAIRS) {
        if (!(fg in colours) || !(bg in colours)) continue;
        const ratio = contrast(colours[fg], colours[bg]);
        assert.ok(ratio >= min, `${env} ${scheme}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1, needs ${min}:1`);
      }
    });
  }
}

test('plate is dark in both themes', () => {
  const { light, dark } = palette('plate');
  assert.ok(luminance(light['--bg']) < 0.05);
  assert.ok(luminance(dark['--bg']) < 0.05);
});

test('the shared data-style rule sets the one button radius', () => {
  const shared = lightCss.match(/\[data-style\]\s*\{([^}]*)\}/);
  assert.ok(shared, 'shared [data-style] rule not found');
  assert.equal(declarations(shared[1])['--radius'], '4px');
});

test('no environment overrides the radius', () => {
  for (const env of ENVS) {
    const { light, dark } = palette(env);
    assert.equal(light['--radius'], undefined, `${env} light sets --radius`);
    assert.equal(dark['--radius'], undefined, `${env} dark sets --radius`);
  }
});

const SCREEN_ROOTS = ['#chapter', '#lab', '#qubit', '#depth-panel'];

function rootBackgroundShorthands(css) {
  const flagged = [];
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const roots = selectors.split(',').map((s) => s.trim());
    if (roots.some((s) => SCREEN_ROOTS.includes(s)) && /(^|[\s;])background\s*:/.test(body)) flagged.push(selectors.trim());
  }
  return flagged;
}

test('no screen root resets the environment grid with the background shorthand', async () => {
  const css = (await Promise.all(['css/chapter.css', 'css/theme.css'].map((f) => readFile(new URL(f, root), 'utf8')))).join('\n');
  assert.deepEqual(rootBackgroundShorthands(css), []);
  assert.deepEqual(rootBackgroundShorthands('#chapter { background: #fff; }'), ['#chapter']);
});

test('each environment keeps its own extra tokens in both schemes', () => {
  const EXTRAS = { lab: ['--mark'], notes: ['--tab', '--cover', '--margin', '--tape'], story: [], plate: ['--glass', '--glass-2'] };
  const ALL_EXTRAS = ['--mark', '--tab', '--cover', '--margin', '--tape', '--glass', '--glass-2'];
  for (const env of ENVS) {
    const { light, dark } = palette(env);
    for (const scheme of [light, dark]) {
      for (const token of EXTRAS[env]) assert.ok(token in scheme, `${env} lacks ${token}`);
      for (const token of ALL_EXTRAS.filter((t) => !EXTRAS[env].includes(t))) {
        assert.ok(!(token in scheme), `${env} unexpectedly defines ${token}`);
      }
    }
  }
});
