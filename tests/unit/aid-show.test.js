import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createAid } from '../../src/ui/aid-view.js';
import { measurePoints } from '../../src/chapters/ch01.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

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
    focusOptions: null,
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
    focus(options) {
      this.focusOptions = options;
    },
  };
}

function fakeDocument() {
  const created = [];
  return {
    createElement(tag) {
      const node = fakeElement(tag);
      created.push(node);
      return node;
    },
    getElementById(id) {
      return created.findLast((node) => node.id === id);
    },
  };
}

const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const data = await readJson('../../data/chapters/ch01.json');
const chapter = { ...data, id: 'ch01' };

describe('the show-me aid', () => {
  test('before level 3 there is no show-me button and no points', () => {
    const aid = createAid({ doc: fakeDocument(), t, chapter, tried: ['wien', 'wien'], seed: 7, refresh() {} });
    const view = aid.view();
    assert.equal(view.children.some((child) => child.id === 'aid-show'), false);
    assert.deepEqual(aid.points(), []);
    assert.equal(aid.state().shown, false);
  });

  test('at level 3 the show-me button is offered', () => {
    const aid = createAid({ doc: fakeDocument(), t, chapter, tried: ['wien', 'wien', 'wien'], seed: 7, refresh() {} });
    const show = aid.view().children.find((child) => child.id === 'aid-show');
    assert.equal(show.textContent, t('action.showMe'));
    assert.equal(aid.view().children.some((child) => child.id === 'aid-shown'), false);
  });

  test('clicking show-me refreshes, reveals the measured points and focuses the note', () => {
    const doc = fakeDocument();
    let refreshes = 0;
    let view = null;
    const aid = createAid({
      doc,
      t,
      chapter,
      tried: ['wien', 'wien', 'wien'],
      seed: 7,
      refresh() {
        refreshes += 1;
        view = aid.view();
      },
    });
    aid.view().children.find((child) => child.id === 'aid-show').click();
    assert.equal(refreshes, 1);
    assert.equal(aid.state().shown, true);
    assert.deepEqual(aid.points().map(({ temperature, value, sigma }) => ({ temperature, value, sigma })), measurePoints(chapter.experiment, 7).map(({ temperature, value, sigma }) => ({ temperature, value, sigma })));
    assert.equal(aid.points().length, chapter.experiment.temperatures.length);
    assert.equal(view.children.some((child) => child.id === 'aid-show'), false);
    const note = view.children.find((child) => child.id === 'aid-shown');
    assert.equal(note.tag, 'p');
    assert.equal(note.textContent, t('chapter.showMe'));
    assert.equal(note.getAttribute('tabindex'), '-1');
    assert.deepEqual(doc.getElementById('aid-shown').focusOptions, { preventScroll: true });
  });

  test('reset hides the points again', () => {
    const aid = createAid({ doc: fakeDocument(), t, chapter, tried: ['wien', 'wien', 'wien'], seed: 7, refresh() {} });
    aid.view().children.find((child) => child.id === 'aid-show').click();
    aid.reset();
    assert.equal(aid.state().shown, false);
    assert.deepEqual(aid.points(), []);
  });
});
