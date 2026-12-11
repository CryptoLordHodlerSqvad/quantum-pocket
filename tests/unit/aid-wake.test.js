import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAid } from '../../src/ui/aid-view.js';

function fakeElement(tag) {
  const listeners = {};
  const attributes = {};
  return {
    tag,
    children: [],
    id: '',
    className: '',
    textContent: '',
    hidden: false,
    append(...nodes) {
      this.children.push(...nodes);
    },
    setAttribute(name, value) {
      attributes[name] = value;
    },
    getAttribute(name) {
      return attributes[name];
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    click() {
      listeners.click();
    },
  };
}

const doc = { createElement: fakeElement };
const t = (key) => key;
const chapter = { id: 'ch01' };

test('wake turns the hypotheses line into the level-1 line in place', () => {
  const aid = createAid({ doc, t, chapter, tried: [] });
  const line = aid.view().children[0];
  assert.equal(line.textContent, 'chapter.choose');
  assert.equal(aid.wake(), true);
  assert.equal(line.textContent, 'ch01.ladder.point');
  assert.equal(line.getAttribute('role'), 'status');
  assert.equal(aid.wake(), false);
});

test('a new view after wake shows the level-1 line, after sleep the choose line', () => {
  const aid = createAid({ doc, t, chapter, tried: [] });
  aid.view();
  aid.wake();
  assert.equal(aid.view().children[0].textContent, 'ch01.ladder.point');
  aid.sleep();
  assert.equal(aid.view().children[0].textContent, 'chapter.choose');
});

test('wake does nothing once the player already tried', () => {
  const aid = createAid({ doc, t, chapter, tried: ['wien'] });
  const line = aid.view().children[0];
  assert.equal(line.textContent, 'ch01.ladder.point');
  assert.equal(aid.wake(), false);
  assert.equal(line.textContent, 'ch01.ladder.point');
});

test('wake leaves the saved aid state unchanged', () => {
  const aid = createAid({ doc, t, chapter, tried: [] });
  aid.view();
  aid.wake();
  assert.deepEqual(aid.state(), { level: 0, asked: false, shown: false });
});

test('wake before any view returns true and throws nothing', () => {
  const aid = createAid({ doc, t, chapter, tried: [] });
  assert.equal(aid.wake(), true);
});
