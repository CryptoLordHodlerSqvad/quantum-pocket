import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('main wires the term marks to the dictionary of the language', async () => {
  const source = await read('../../src/main.js');
  assert.match(source, /import \{ termIndex \} from '\.\/i18n\/terms\.js'/);
  assert.match(source, /import \{ observeTerms \} from '\.\/ui\/terms\.js'/);
  assert.match(source, /observeTerms\(\{ doc: document, t, index: termIndex\(dictionaries\[lang\], lang\), lang \}\);/);
});

test('the loader fetches the terms file of each language', async () => {
  const source = await read('../../src/i18n/load.js');
  assert.match(source, /i18n\/terms\.\$\{lang\}\.json/);
});

test('terms.css is linked after plate.css and before photo.css, explore.css stays last', async () => {
  const html = await read('../../index.html');
  const links = [...html.matchAll(/href="\.\/css\/([^"]+)"/g)].map((match) => match[1]);
  const at = (name) => links.indexOf(name);
  assert.equal(at('terms.css'), at('plate.css') + 1);
  assert.equal(at('photo.css'), at('terms.css') + 1);
  assert.equal(links.at(-1), 'explore.css');
});

test('the term hit area stays inside the line box', async () => {
  const css = await read('../../css/terms.css');
  const rule = css.match(/\.term::after \{[^}]*\}/)[0];
  assert.doesNotMatch(rule, /min-block-size/);
  assert.match(rule, /top: 0;/);
  assert.match(rule, /bottom: 0;/);
});

test('the term observer leaves controls, summaries, details and labels alone', async () => {
  const source = await read('../../src/ui/terms.js');
  for (const tag of ['summary', 'details', 'label']) {
    assert.match(source, new RegExp(`const INERT = '[^']*\\b${tag}\\b`));
  }
});

test('the card close button is at least 44 px wide', async () => {
  const css = await read('../../css/terms.css');
  assert.match(css, /\.term-card-close \{[^}]*min-inline-size: 44px;/);
});

test('the term card closes on a capture click, so the tapped control keeps its click', async () => {
  const source = await read('../../src/ui/terms.js');
  assert.match(source, /'pointerup',\s*\(event\) => \{\s*if \(outsideCard\(event\) && !event\.target\.closest\(CONTROL\)\) card\.close\(false\);\s*\},\s*\{ capture: true \}/);
  assert.match(source, /'click',\s*\(event\) => \{\s*if \(outsideCard\(event\)\) card\.close\(false\);\s*\},\s*\{ capture: true \}/);
  assert.doesNotMatch(source, /'pointerdown'/);
});

test('the term observer writes text with textContent and never innerHTML', async () => {
  const source = await read('../../src/ui/terms.js');
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
});

test('every term word has a definition in both languages', async () => {
  const keysOf = async (lang) => Object.keys(JSON.parse(await read(`../../i18n/terms.${lang}.json`)));
  const [en, it] = await Promise.all([keysOf('en'), keysOf('it')]);
  for (const [lang, keys] of [['en', en], ['it', it]]) {
    for (const key of keys.filter((name) => /^term\.[A-Za-z0-9]+\.word$/.test(name))) {
      assert.ok(keys.includes(key.replace(/\.word$/, '.text')), `${lang}: ${key} has no text`);
    }
  }
  assert.deepEqual(en.sort(), it.sort());
});
