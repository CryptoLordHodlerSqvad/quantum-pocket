import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { themeColorOf, watchThemeColor } from '../../src/ui/theme-color.js';

const source = readFileSync(new URL('../../src/ui/theme-color.js', import.meta.url), 'utf8');

function element(bg, parent = null, style = null) {
  return {
    parent,
    closest(selector) {
      assert.equal(selector, '[data-style]');
      for (let node = this; node; node = node.parent) if (node.style) return node;
      return null;
    },
    style,
    bg,
  };
}

function fakes({ top, root = element('#root'), mutation = null, media = null } = {}) {
  const computed = new Map();
  const meta = { attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } };
  const doc = {
    documentElement: root,
    elementFromPoint(x, y) {
      assert.equal(x, 200);
      assert.equal(y, 1);
      return top ?? null;
    },
    querySelector(selector) {
      assert.equal(selector, 'meta[name="theme-color"]');
      return meta;
    },
  };
  const win = {
    innerWidth: 400,
    getComputedStyle(node) {
      return { getPropertyValue: (name) => (name === '--bg' ? `  ${computed.get(node) ?? ''}  ` : '') };
    },
    MutationObserver: class {
      constructor(callback) { mutation.callback = callback; }
      observe(target, options) { mutation.target = target; mutation.options = options; }
    },
    matchMedia(query) {
      media.query = query;
      return { addEventListener: (type, listener) => { media.type = type; media.listener = listener; } };
    },
  };
  return { doc, win, meta, computed, mutation, media };
}

test('themeColorOf returns the --bg of the closest data-style ancestor', () => {
  const story = element('#story', null, 'story');
  const label = element('label', story);
  const { doc, win, computed } = fakes({ top: label });
  computed.set(story, '#story');
  assert.equal(themeColorOf(doc, win), '#story');
});

test('themeColorOf falls back to the root when no data-style ancestor or no element', () => {
  const root = element('#root');
  const plain = element('plain', root);
  const { doc, win, computed } = fakes({ top: plain, root });
  computed.set(root, '#root');
  assert.equal(themeColorOf(doc, win), '#root');
  const empty = fakes({ top: null, root });
  empty.computed.set(root, '#root');
  assert.equal(themeColorOf(empty.doc, empty.win), '#root');
});

test('watchThemeColor writes the meta now and again after a mutation or a media change', () => {
  const plate = element('#plate', null, 'plate');
  const mutation = {};
  const media = {};
  const { doc, win, meta, computed } = fakes({ top: plate, mutation, media });
  computed.set(plate, '#plate');
  watchThemeColor(doc, win);
  assert.equal(meta.attributes.content, '#plate');
  assert.equal(mutation.target, doc.documentElement);
  assert.deepEqual(mutation.options, { attributes: true, subtree: true, attributeFilter: ['data-style', 'hidden'] });
  assert.equal(media.query, '(prefers-color-scheme: dark)');
  assert.equal(media.type, 'change');

  computed.set(plate, '#dark-plate');
  mutation.callback([]);
  assert.equal(meta.attributes.content, '#dark-plate');
  media.listener();
  assert.equal(meta.attributes.content, '#dark-plate');
});

test('theme-color.js has no colour literal and no hex or rgb in its source', () => {
  assert.equal(source.includes('#'), false);
  assert.equal(source.includes('rgb('), false);
});
