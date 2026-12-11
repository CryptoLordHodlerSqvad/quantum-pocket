import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createMotion } from '../../src/ui/motion.js';

const QUERY = '(prefers-reduced-motion: reduce)';

function fakeEnv({ matches = false, hasMatchMedia = true } = {}) {
  const doc = { documentElement: { dataset: {} } };
  const media = { matches, listener: null };
  media.addEventListener = (type, fn) => {
    if (type === 'change') media.listener = fn;
  };
  const win = {};
  if (hasMatchMedia) {
    win.matchMedia = (query) => {
      win.lastQuery = query;
      return media;
    };
  }
  return { doc, win, media };
}

test('queries the reduced-motion media feature exactly', () => {
  const { doc, win } = fakeEnv();
  createMotion({ doc, win, forced: null });
  assert.equal(win.lastQuery, QUERY);
});

test('system off and not forced leaves no motion attribute', () => {
  const { doc, win } = fakeEnv();
  const motion = createMotion({ doc, win, forced: null });
  assert.equal(doc.documentElement.dataset.motion, undefined);
  assert.equal(motion.reduced(), false);
});

test('forcing reduce sets the attribute and set(null) removes it', () => {
  const { doc, win } = fakeEnv();
  const motion = createMotion({ doc, win, forced: 'reduce' });
  assert.equal(doc.documentElement.dataset.motion, 'reduce');
  motion.set(null);
  assert.equal(doc.documentElement.dataset.motion, undefined);
  assert.equal(motion.reduced(), false);
});

test('system on sets the attribute even when not forced', () => {
  const { doc, win } = fakeEnv({ matches: true });
  const motion = createMotion({ doc, win, forced: null });
  assert.equal(doc.documentElement.dataset.motion, 'reduce');
  assert.equal(motion.system(), true);
});

test('a change event on the media query follows the system value', () => {
  const { doc, win, media } = fakeEnv();
  const motion = createMotion({ doc, win, forced: null });
  media.matches = true;
  media.listener();
  assert.equal(doc.documentElement.dataset.motion, 'reduce');
  media.matches = false;
  media.listener();
  assert.equal(doc.documentElement.dataset.motion, undefined);
  assert.equal(motion.system(), false);
});

test('without matchMedia the system value is false and forcing still works', () => {
  const { doc, win } = fakeEnv({ hasMatchMedia: false });
  const motion = createMotion({ doc, win, forced: 'reduce' });
  assert.equal(motion.system(), false);
  assert.equal(doc.documentElement.dataset.motion, 'reduce');
});

test('no stylesheet uses prefers-reduced-motion and the theme uses the attribute', async () => {
  const cssDir = new URL('../../css/', import.meta.url);
  const files = (await readdir(cssDir)).filter((name) => name.endsWith('.css'));
  const sheets = await Promise.all(files.map((name) => readFile(new URL(name, cssDir), 'utf8')));
  for (const sheet of sheets) {
    assert.equal(sheet.includes('prefers-reduced-motion'), false);
  }
  const theme = await readFile(new URL('theme.css', cssDir), 'utf8');
  assert.ok(theme.includes(":root[data-motion='reduce'] #chapter .chapter-stamp"));
});

test('watchers run after a system change, with the attribute already updated', () => {
  const { doc, win, media } = fakeEnv();
  const motion = createMotion({ doc, win, forced: null });
  const seen = [];
  motion.watch(() => seen.push(doc.documentElement.dataset.motion));
  media.matches = true;
  media.listener();
  assert.deepEqual(seen, ['reduce']);
});

test('watch adds no second listener to the media query', () => {
  const { doc, win, media } = fakeEnv();
  let changeListeners = 0;
  const add = media.addEventListener;
  media.addEventListener = (type, fn) => {
    if (type === 'change') changeListeners += 1;
    add(type, fn);
  };
  const motion = createMotion({ doc, win, forced: null });
  motion.watch(() => {});
  motion.watch(() => {});
  assert.equal(changeListeners, 1);
});
