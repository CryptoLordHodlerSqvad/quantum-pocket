import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createAid } from '../../src/ui/aid-view.js';
import { createChapterHeader } from '../../src/ui/chapter-header.js';
import { hypothesesView } from '../../src/ui/chapter-views.js';
import { kindOf } from '../../src/chapters/kinds.js';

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
const chapter = { ...JSON.parse(await readFile(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8')), id: 'ch01' };

describe('retesting a refuted hypothesis', () => {
  test('points show for a tested hypothesis only, and are the chapter measurement', () => {
    const aid = createAid({ doc: fakeDocument(), t, chapter, tried: ['wien'], seed: 7, refresh() {} });
    assert.deepEqual(aid.points('wien'), kindOf(chapter).points(chapter, 7));
    assert.equal(aid.points('wien').length, chapter.experiment.temperatures.length);
    assert.deepEqual(aid.points('planck'), []);
    assert.deepEqual(aid.points(), []);
  });

  test('retest records the attempt, refreshes once and keeps the ladder at level 2', () => {
    const tried = ['wien'];
    let refreshes = 0;
    const aid = createAid({
      doc: fakeDocument(),
      t,
      chapter,
      tried,
      seed: 7,
      refresh: () => (refreshes += 1),
    });
    aid.retest('wien');
    assert.deepEqual(tried, ['wien', 'wien']);
    assert.equal(refreshes, 1);
    assert.equal(aid.state().level, 2);
  });
});

describe('the chapter header after a refuted test', () => {
  const picker = { label: () => fakeElement('button') };
  const headerChapter = { title: { key: 'ch99.title' } };
  const stepTextAfter = (...args) => {
    const header = createChapterHeader({ doc: fakeDocument(), t, chapter: headerChapter, picker, onBack() {} });
    header.update(...args);
    return header.bar.children[0].textContent;
  };
  const stepOne = t('chapter.stepOf', { params: { n: 1, total: 3, name: t('chapter.step1') } });

  test('hypotheses after a refuted test show step 2', () => {
    assert.equal(
      stepTextAfter('hypotheses', ['wien']),
      t('chapter.stepOf', { params: { n: 2, total: 3, name: t('chapter.step2') } }),
    );
  });

  test('hypotheses without a refuted test show step 1', () => {
    assert.equal(stepTextAfter('hypotheses', []), stepOne);
    assert.equal(stepTextAfter('hypotheses'), stepOne);
  });
});

class FakeNode {
  constructor(tag, text = '') {
    this.tag = tag;
    this.id = '';
    this.className = '';
    this.attributes = {};
    this.dataset = {};
    this.type = '';
    this.children = [];
    this.listener = null;
    this.ownText = text;
  }
  get textContent() {
    return this.ownText + this.children.map((child) => child.textContent).join('');
  }
  set textContent(value) {
    this.ownText = value;
  }
  setAttribute(name, value) {
    this.attributes[name] = value;
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.children = nodes;
  }
  addEventListener(_type, listener) {
    this.listener = listener;
  }
}

const cardDoc = () => ({
  documentElement: { lang: 'en' },
  defaultView: { innerHeight: 640 },
  getElementById: () => null,
  createElement: (tag) => new FakeNode(tag),
  createElementNS: (_ns, tag) => new FakeNode(tag),
  createTextNode: (text) => new FakeNode('#text', text),
});

function cardsOf(view) {
  return view.children.find((child) => child.id === 'chapter-cards');
}

function cardFor(view, id) {
  return cardsOf(view).children.find((card) => card.dataset.hypothesis === id);
}

describe('hypothesis cards after a refuted test', () => {
  const calls = { retest: [], onTest: [] };
  const context = {
    doc: cardDoc(),
    t,
    chapter,
    storage: null,
    aid: {
      view: () => new FakeNode('div', 'aid'),
      points: (id) => (id === 'wien' ? [{ x: 1000, y: 1, sigma: 0.1 }] : []),
      retest: (id) => calls.retest.push(id),
    },
    details: { thumb() {} },
    tried: ['wien'],
    onTest: (id) => calls.onTest.push(id),
  };

  test('the refuted card says it was tested and offers to test again', () => {
    const view = hypothesesView(context);
    const wien = cardFor(view, 'wien');
    const tested = wien.children.find((child) => child.className === 'chapter-tested');
    assert.equal(tested.textContent, 'chapter.tested{}');
    assert.equal(wien.children.at(-1).textContent, 'action.testAgain{}');
    wien.children.at(-1).listener();
    assert.deepEqual(calls, { retest: ['wien'], onTest: [] });
  });

  test('an untested card has no tested note and offers the first test', () => {
    const view = hypothesesView(context);
    const planck = cardFor(view, 'planck');
    assert.equal(planck.children.some((child) => child.className === 'chapter-tested'), false);
    assert.equal(planck.children.at(-1).textContent, 'action.test{}');
    planck.children.at(-1).listener();
    assert.deepEqual(calls, { retest: ['wien'], onTest: ['planck'] });
  });
});

test('hypothesisCard retests a refuted card instead of opening the bench', async () => {
  const source = await readFile(new URL('../../src/ui/chapter-views.js', import.meta.url), 'utf8');
  const card = source.slice(source.indexOf('function hypothesisCard('), source.indexOf('function choiceButton('));
  assert.ok(card.includes('context.aid.retest(hypothesis.id)'));
});
