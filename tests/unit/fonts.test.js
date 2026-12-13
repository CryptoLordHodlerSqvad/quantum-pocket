import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { codepoints } from './woff2-cmap.js';
import { precacheList } from '../../src/sw/logic.js';

const root = new URL('../../', import.meta.url);
const FONT_DIR = new URL('vendor/fonts/', root);
const NEWSREADER_FALLBACK = 'ΔΠαβεθλμνπρστφψϑ⁵⁻₀₁₂ₜ→∂√∝✓';
const PLEX_FALLBACK = 'ΔΠαβεθλμνρστφψϑ⁻ₜ∝';
const CAVEAT_FALLBACK = 'ΔΠαβεθλνπρστφψϑ⁻ₜ→∂√∝✓';
const FALLBACK_BY_FAMILY = {
  'newsreader-1.003': NEWSREADER_FALLBACK,
  'ibm-plex-mono-2.3': PLEX_FALLBACK,
  'caveat-2.000': CAVEAT_FALLBACK,
};
const FONT_FACE_COUNT = 9;
const CHECK = 0x2713;
const ALLOWED_HAND = ['theme.css', 'notebook.css'];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((e) => (e.isDirectory() ? walk(new URL(`${e.name}/`, dir)) : [new URL(e.name, dir)])),
  );
  return nested.flat();
}

function strings(value) {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

function relative(url) {
  return `./${url.href.slice(root.href.length)}`;
}

function codepointSet(text) {
  return new Set([...text].map((c) => c.codePointAt(0)));
}

async function jsonTextChars() {
  const dirs = [new URL('i18n/', root), new URL('data/', root)];
  const files = (await Promise.all(dirs.map(walk))).flat().filter((u) => u.pathname.endsWith('.json'));
  const texts = await Promise.all(files.map(async (u) => strings(JSON.parse(await readFile(u, 'utf8')))));
  return new Set([...texts.flat().join('')].map((c) => c.codePointAt(0)).filter((cp) => cp >= 0x20));
}

const TEXT_CHARS = await jsonTextChars();
const FONT_FILES = (await walk(FONT_DIR)).filter((u) => u.pathname.endsWith('.woff2'));
const FAMILIES = Object.keys(FALLBACK_BY_FAMILY);

function family(url) {
  return url.pathname.split('/').at(-2);
}

function describe(cps) {
  return [...cps].map((cp) => String.fromCodePoint(cp)).join(' ');
}

function diffMessage(family, missing, expected) {
  const added = [...missing].filter((cp) => !expected.has(cp));
  const removed = [...expected].filter((cp) => !missing.has(cp));
  return `${family}: added [${describe(added)}] removed [${describe(removed)}]`;
}

test('every woff2 under vendor/fonts parses and maps a, è and «', async () => {
  assert.ok(FONT_FILES.length > 0);
  for (const url of FONT_FILES) {
    const cps = codepoints(await readFile(url));
    for (const cp of [0x61, 0xe8, 0xab]) assert.ok(cps.has(cp), `${url.pathname} lacks U+${cp.toString(16)}`);
  }
});

test('positive control: Newsreader 400 lacks ✓ and Plex Mono 500 has it', async () => {
  const newsreader = codepoints(await readFile(new URL('newsreader-1.003/newsreader-400.woff2', FONT_DIR)));
  const plex = codepoints(await readFile(new URL('ibm-plex-mono-2.3/ibm-plex-mono-500.woff2', FONT_DIR)));
  assert.equal(newsreader.has(CHECK), false);
  assert.equal(plex.has(CHECK), true);
});

for (const name of FAMILIES) {
  test(`${name} misses exactly its fallback characters`, async () => {
    const expected = codepointSet(FALLBACK_BY_FAMILY[name]);
    const files = FONT_FILES.filter((u) => family(u) === name);
    assert.ok(files.length > 0, `${name} has no woff2 files`);
    for (const url of files) {
      const have = codepoints(await readFile(url));
      const missing = new Set([...TEXT_CHARS].filter((cp) => !have.has(cp)));
      const same = missing.size === expected.size && [...missing].every((cp) => expected.has(cp));
      assert.ok(same, diffMessage(url.pathname, missing, expected));
    }
  });
}

const html = await readFile(new URL('index.html', root), 'utf8');

test('index.html declares exactly nine font faces with swap and existing files', async () => {
  const faces = html.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  assert.equal(faces.length, FONT_FACE_COUNT);
  for (const face of faces) {
    if (face.includes('url(')) assert.match(face, /font-display:\s*swap/);
  }
  const targets = [...html.matchAll(/url\(\s*'?([^')]*)'?\s*\)/g)].map((m) => m[1]);
  for (const target of targets) {
    assert.ok(target.startsWith('./vendor/fonts/'), `${target} is outside vendor/fonts`);
    await access(new URL(target, root));
  }
  assert.deepEqual(new Set(targets), new Set(FONT_FILES.map(relative)));
});

test('index.html keeps every font face inside the inert font-faces template', () => {
  const template = html.match(/<template id="font-faces">([\s\S]*?)<\/template>/);
  assert.ok(template, 'missing template#font-faces');
  assert.equal((template[1].match(/@font-face/g) ?? []).length, FONT_FACE_COUNT);
  assert.equal(html.replace(template[0], '').includes('@font-face'), false);
});

test('index.html has no external font, import or font preload', () => {
  for (const banned of ['fonts.googleapis', 'http', '@import']) assert.equal(html.includes(banned), false, banned);
  const preloads = html.match(/<link[^>]*rel=["']preload["'][^>]*>/g) ?? [];
  for (const link of preloads) assert.equal(link.includes('font'), false, link);
});

for (const name of FAMILIES) {
  test(`${name} ships its OFL licence`, async () => {
    const text = await readFile(new URL(`${name}/OFL.txt`, FONT_DIR), 'utf8');
    assert.ok(text.includes('SIL Open Font License'));
  });
}

function declarations(block) {
  const map = {};
  for (const [, name, value] of block.matchAll(/(--[\w-]+):\s*([^;]+);/g)) map[name] = value.trim();
  return map;
}

test('the shared rule and theme set the families as planned', async () => {
  const [env, theme] = await Promise.all(['css/environments.css', 'css/theme.css'].map((f) => readFile(new URL(f, root), 'utf8')));
  const shared = declarations(env.match(/\[data-style\]\s*\{([^}]*)\}/)[1]);
  assert.ok(shared['--font'].startsWith("'Newsreader'"));
  assert.ok(shared['--font-mono'].startsWith("'QP Mono'"));
  const themed = declarations(theme);
  assert.ok(themed['--font-hand'].startsWith("'Caveat'"));
  assert.equal(declarations(theme.match(/:root\s*\{([^}]*)\}/)[1])['--font'].includes('Newsreader'), false);
});

test('the reserved font name Plex appears in no page or stylesheet', async () => {
  const cssFiles = (await walk(new URL('css/', root))).filter((u) => u.pathname.endsWith('.css'));
  const files = [new URL('index.html', root), ...cssFiles];
  const sources = await Promise.all(files.map((u) => readFile(u, 'utf8')));
  for (const [i, text] of sources.entries()) assert.equal(text.includes('Plex'), false, files[i].pathname);
});

test('handwriting is only used by theme.css and notebook.css', async () => {
  const cssFiles = (await walk(new URL('css/', root))).filter((u) => u.pathname.endsWith('.css'));
  const users = [];
  for (const url of cssFiles) {
    if ((await readFile(url, 'utf8')).includes('--font-hand')) users.push(url.pathname.split('/').at(-1));
  }
  for (const user of users) assert.ok(ALLOWED_HAND.includes(user), `${user} uses --font-hand`);
});

test('the service worker precaches a font file', () => {
  assert.ok(precacheList(['vendor/fonts/newsreader-1.003/newsreader-400.woff2']).includes('./vendor/fonts/newsreader-1.003/newsreader-400.woff2'));
});
