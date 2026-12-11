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
const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const chapter = { id: 'ch01' };

test('with no useless outcome the aid shows only the first line', () => {
  const aid = createAid({ doc, t, chapter, tried: [] });
  const view = aid.view();
  assert.equal(view.tag, 'div');
  assert.equal(view.id, 'chapter-aid');
  assert.equal(view.children.length, 1);
  assert.equal(view.children[0].tag, 'p');
  assert.equal(view.children[0].id, 'chapter-aid-line');
  assert.equal(view.children[0].textContent, t('chapter.choose'));
  assert.deepEqual(aid.state(), { level: 0, asked: false, shown: false });
});

test('one useless outcome points to the next step without the ask button', () => {
  const aid = createAid({ doc, t, chapter, tried: ['wien'] });
  const view = aid.view();
  assert.equal(view.children[0].textContent, t('ch01.ladder.point'));
  assert.equal(view.children.some((child) => child.id === 'aid-ask'), false);
});

test('two useless outcomes add the ask button and the closed quote', () => {
  const aid = createAid({ doc, t, chapter, tried: ['wien', 'wien'] });
  const [line, ask, quote] = aid.view().children;
  assert.equal(line.textContent, t('ch01.ladder.point'));
  assert.equal(ask.id, 'aid-ask');
  assert.equal(ask.textContent, t('action.ask', { params: { name: t('ch01.ladder.askName') } }));
  assert.equal(ask.getAttribute('aria-expanded'), 'false');
  assert.equal(ask.getAttribute('aria-controls'), 'aid-quote');
  assert.equal(quote.id, 'aid-quote');
  assert.equal(quote.hidden, true);
  const [words, by, told] = quote.children;
  assert.equal(words.textContent, t('ch01.ladder.ask'));
  assert.equal(words.className, '');
  assert.equal(by.textContent, t('ch01.ladder.askBy'));
  assert.equal(by.className, 'chapter-source');
  assert.equal(told.textContent, t('chapter.told'));
  assert.equal(told.className, 'chapter-source');
});

test('the ask button toggles the quote in place and reset closes it', () => {
  const aid = createAid({ doc, t, chapter, tried: ['wien', 'wien'] });
  const [, ask, quote] = aid.view().children;
  ask.click();
  assert.equal(ask.getAttribute('aria-expanded'), 'true');
  assert.equal(quote.hidden, false);
  assert.equal(aid.state().asked, true);
  ask.click();
  assert.equal(ask.getAttribute('aria-expanded'), 'false');
  assert.equal(quote.hidden, true);
  ask.click();
  aid.reset();
  assert.equal(aid.state().asked, false);
  assert.equal(aid.view().children[2].hidden, true);
});

test('the level reads the tried list live', () => {
  const tried = [];
  const aid = createAid({ doc, t, chapter, tried });
  tried.push('wien');
  tried.push('wien');
  assert.equal(aid.state().level, 2);
});
