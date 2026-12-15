import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { moreButton } from '../../src/ui/more.js';
import { createTranslator } from '../../src/i18n/t.js';

const dictionaries = {
  en: {
    'action.more': 'Tell me more',
    'chapter.source': 'Source: {source}',
    'demo.three': { explorer: 'E', enthusiast: 'N', researcher: 'R' },
    'demo.sameStart': { explorer: 'E', enthusiast: 'E', researcher: 'R' },
    'demo.flat': { explorer: 'S', enthusiast: 'S', researcher: 'S' },
  },
};
const t = createTranslator({ dictionaries, lang: 'en', onMissing: () => {} });

function fakeElement(doc, tag) {
  return {
    tag,
    className: '',
    textContent: '',
    type: '',
    hidden: false,
    listener: null,
    after(node) {
      doc.siblings.splice(doc.siblings.indexOf(this) + 1, 0, node);
    },
    addEventListener(_type, listener) {
      this.listener = listener;
    },
  };
}

function fakeDocument() {
  const doc = {
    siblings: [],
    createElement: (tag) => fakeElement(doc, tag),
  };
  return doc;
}

function setup(key, options) {
  const doc = fakeDocument();
  const paragraph = fakeElement(doc, 'p');
  paragraph.textContent = t(key, { depth: options.depth ?? 'explorer' });
  doc.siblings.push(paragraph);
  const node = moreButton({ doc, t, paragraph, key, ...options });
  const click = () => node.listener();
  return { doc, paragraph, node, click };
}

const details = (doc) => doc.siblings.filter((n) => n.className === 'more-detail');
const sources = (doc) => doc.siblings.filter((n) => n.className === 'chapter-source');

test('three depths: first click adds one detail, second changes it, then hidden', () => {
  const { doc, paragraph, node, click } = setup('demo.three', { depth: 'explorer' });
  assert.equal(node.hidden, false);
  assert.equal(node.textContent, 'Tell me more');
  click();
  assert.equal(paragraph.textContent, 'E');
  assert.equal(details(doc).length, 1);
  assert.equal(doc.siblings[1], details(doc)[0]);
  assert.equal(details(doc)[0].textContent, 'N');
  assert.equal(node.hidden, false);
  click();
  assert.equal(paragraph.textContent, 'E');
  assert.equal(details(doc).length, 1);
  assert.equal(details(doc)[0].textContent, 'R');
  assert.equal(node.hidden, true);
});

test('three depths with source: third click adds the source after the detail, then hidden', () => {
  const { doc, node, click } = setup('demo.three', { depth: 'explorer', source: 'Bohr 1913' });
  click();
  click();
  assert.equal(node.hidden, false);
  click();
  assert.equal(sources(doc).length, 1);
  assert.equal(doc.siblings[doc.siblings.indexOf(details(doc)[0]) + 1], sources(doc)[0]);
  assert.equal(sources(doc)[0].textContent, 'Source: Bohr 1913');
  assert.equal(node.hidden, true);
  click();
  assert.equal(sources(doc).length, 1);
});

test('researcher depth without source: hidden at creation', () => {
  const { node } = setup('demo.three', { depth: 'researcher' });
  assert.equal(node.hidden, true);
});

test('enthusiast equal to explorer: one click shows the researcher text', () => {
  const { doc, paragraph, node, click } = setup('demo.sameStart', { depth: 'explorer' });
  assert.equal(node.hidden, false);
  click();
  assert.equal(paragraph.textContent, 'E');
  assert.equal(details(doc)[0].textContent, 'R');
  assert.equal(node.hidden, true);
});

test('same text at all depths without source: hidden at creation', () => {
  const { node } = setup('demo.flat', { depth: 'explorer' });
  assert.equal(node.hidden, true);
});

test('chapter-history never passes source to moreButton', () => {
  const source = readFileSync(new URL('../../src/ui/chapter-history.js', import.meta.url), 'utf8');
  const calls = source.match(/moreButton\(\{[^}]*\}/g) ?? [];
  assert.ok(calls.length > 0);
  for (const call of calls) assert.doesNotMatch(call, /source/);
});
