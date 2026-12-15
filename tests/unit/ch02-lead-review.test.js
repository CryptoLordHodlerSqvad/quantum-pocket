import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { frequencyTHz, kind, wavelengthNm } from '../../src/chapters/ch02.js';
import { millikanChart } from '../../src/ui/ch02-explore-chart.js';
import { createLightRun } from '../../src/ui/ch02-run.js';
import { useManualTime } from '../../src/ui/chapter-clock.js';
import { createTranslator } from '../../src/i18n/t.js';

globalThis.requestAnimationFrame ??= () => 0;

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch02.json', import.meta.url), 'utf8'));

function fakeNode(tag) {
  return {
    tag,
    attributes: {},
    children: [],
    textContent: '',
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    querySelector: () => null,
  };
}

function texts(node) {
  return [node.textContent, ...(node.children ?? []).flatMap(texts)].filter(Boolean);
}

test('wavelength and frequency convert back and forth through the speed of light', () => {
  assert.ok(Math.abs(wavelengthNm(frequencyTHz(4.047e-7)) - 404.7) < 1e-9);
  assert.ok(Math.abs(wavelengthNm(400) - 749.481145) < 1e-9);
});

test('the Millikan chart writes its frequency ticks in the page language', () => {
  const doc = { documentElement: { lang: 'en' }, createElementNS: (_ns, tag) => fakeNode(tag) };
  const seen = new Set(['lithium']);
  const chart = millikanChart({ doc, t: (key) => key, chapter, metal: 'lithium', seen, thz: 740 });
  const labels = texts(chart.element);
  assert.ok(labels.includes('1,000'));
  assert.ok(labels.includes('1,200'));
  assert.ok(!labels.includes('1000'));
});

test('the live region keeps every line of a frame: the end of one light and the start of the next', () => {
  useManualTime();
  const frames = [];
  const live = { replaceChildren: (...nodes) => frames.push(nodes.map((node) => node.textContent)) };
  const doc = {
    documentElement: { lang: 'en' },
    getElementById: (id) => (id === 'ch02-live' ? live : null),
    createElementNS: (_ns, tag) => fakeNode(tag),
    createElement: (tag) => fakeNode(tag),
  };
  const t = (key, { params = {} } = {}) => `${key} ${JSON.stringify(params)}`;
  const run = createLightRun({
    doc,
    t,
    chapter,
    seed: 1,
    isVisible: () => true,
    onDone: () => {},
    depth: () => 'explorer',
    sound: { tick() {}, chime() {}, thud() {} },
  });
  run.start(chapter.hypotheses.find((h) => h.id === 'einstein'), null);
  for (let ms = 0; ms < 7600; ms += 50) run.advance(50);
  const violet = kind.points(chapter, 1).find((point) => point.id === 'violet');
  assert.ok(violet.times.length > 0);
  const lines = frames.flat();
  assert.deepEqual(frames[1], ['ch02.phase.none {"light":"ch02.light.red {}"}', 'ch02.light.green {}']);
  assert.deepEqual(frames[2], ['ch02.phase.none {"light":"ch02.light.green {}"}', 'ch02.light.violet {}']);
  assert.ok(lines.includes('ch02.phase.first {"light":"ch02.light.violet {}"}'));
  assert.equal(
    lines.at(-1),
    `ch02.phase.end {"light":"ch02.light.violet {}","count":${violet.times.length}}`,
  );
});

test('the end of a light reads its count through the real plural keys', () => {
  for (const [lang, one, other] of [
    ['en', 'Violet: 1 electron', 'Violet: 9 electrons'],
    ['it', 'Violet: 1 elettrone', 'Violet: 9 elettroni'],
  ]) {
    const dictionary = JSON.parse(readFileSync(new URL(`../../i18n/ch02.${lang}.json`, import.meta.url), 'utf8'));
    const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
    assert.equal(t('ch02.phase.end', { params: { light: 'Violet', count: 1 } }), one);
    assert.equal(t('ch02.phase.end', { params: { light: 'Violet', count: 9 } }), other);
  }
});

test('lithium has one work function, read by the nature run, the curve and explore', () => {
  assert.equal(chapter.experiment.workFunction, undefined);
  const lithium = chapter.explore.metals.find((metal) => metal.id === chapter.experiment.metal);
  const violet = kind.points(chapter, 1).find((point) => point.id === 'violet');
  assert.ok(Math.abs(violet.energy - (violet.x * 1e12 * 6.62607015e-34) / 1.602176634e-19 + lithium.workFunction) < 1e-12);
});
