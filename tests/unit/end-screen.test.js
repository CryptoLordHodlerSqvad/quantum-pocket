import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stampNode } from '../../src/ui/stamp.js';

const root = new URL('../../', import.meta.url);
const [endScreen, indexHtml, themeCss, endCss] = await Promise.all([
  readFile(new URL('src/ui/end-screen.js', root), 'utf8'),
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('css/theme.css', root), 'utf8'),
  readFile(new URL('css/end.css', root), 'utf8'),
]);

const fakeDoc = {
  createElement: (tag) => ({ tagName: tag, className: '', id: '', textContent: '', dataset: {} }),
};

test('stampNode adds the extra class after chapter-stamp', () => {
  assert.equal(stampNode(fakeDoc, 'X', 'end-stamp').className, 'chapter-stamp end-stamp');
  assert.equal(stampNode(fakeDoc, 'X', '').className, 'chapter-stamp');
});

test('end-screen uses the journey, the story style, the shared stamp and the end keys', () => {
  for (const part of ['journeyOf(', "setStyle(section, 'story')", 'stampNode(', "'end.closing'", "'end.matched'", "'end.pages'", "'end.discarded'", "'action.timeline'"]) {
    assert.ok(endScreen.includes(part), part);
  }
  for (const banned of ['innerHTML', 'localStorage', 'saveProgress']) {
    assert.ok(!endScreen.includes(banned), banned);
  }
});

test('end-screen gives the stamp the end-stamp id', () => {
  assert.ok(endScreen.includes(".id = 'end-stamp'"));
});

test('index.html loads end.css right before characters.css', () => {
  assert.ok(indexHtml.includes("./css/end.css\">\n<link rel=\"stylesheet\" href=\"./css/characters.css\">"));
});

test('theme and end styles keep the stamp and the reduced-motion rule', () => {
  assert.ok(themeCss.includes('#end .chapter-stamp {'));
  assert.ok(themeCss.includes(":root[data-motion='reduce'] #end .chapter-stamp,"));
  assert.ok(endCss.includes('#end .end-stamp'));
  assert.ok(endCss.includes('var(--accent)'));
  assert.ok(endCss.includes('#end-back'));
  assert.ok(endCss.includes('min-height: 44px'));
});

test('end.css hides the timeline dot on the year stamps', () => {
  assert.ok(endCss.includes('#end .timeline-year::before { content: none; }'));
});

test('end.css scopes the count lines under #end so #end p does not override their size', () => {
  assert.ok(endCss.includes('#end #end-matched, #end #end-pages {'));
});
