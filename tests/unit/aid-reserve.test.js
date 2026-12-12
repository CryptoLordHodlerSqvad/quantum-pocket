import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAid } from '../../src/ui/aid-view.js';

function fakeElement(tag) {
  const attributes = {};
  return {
    tag,
    children: [],
    textContent: '',
    append(...nodes) {
      this.children.push(...nodes);
    },
    setAttribute(name, value) {
      attributes[name] = value;
    },
    getAttribute(name) {
      return attributes[name];
    },
  };
}

const doc = { createElement: fakeElement };
const t = (key) => key;
const chapter = { id: 'ch01' };

test('the choose line reserves room for the idle line it may turn into', () => {
  const line = createAid({ doc, t, chapter, tried: [] }).view().children[0];
  assert.equal(line.textContent, 'chapter.choose');
  assert.equal(line.getAttribute('data-reserve'), 'ch01.ladder.idle');
});

test('the level-1 line never turns into the idle line, so it reserves nothing', () => {
  const line = createAid({ doc, t, chapter, tried: ['wien'] }).view().children[0];
  assert.equal(line.textContent, 'ch01.ladder.point');
  assert.equal(line.getAttribute('data-reserve'), undefined);
});
