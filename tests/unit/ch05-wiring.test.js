import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { historyView, chapterMark } from '../../src/ui/chapter-history.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch05.json', import.meta.url), 'utf8'));
const chapter4 = JSON.parse(readFileSync(new URL('../../data/chapters/ch04.json', import.meta.url), 'utf8'));

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    style: {},
    listener: null,
    type: '',
    disabled: false,
    hidden: false,
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    after() {},
    addEventListener(_type, listener) {
      this.listener = listener;
    },
    querySelector: () => null,
  };
}

function fakeDocument() {
  return {
    documentElement: { lang: 'en' },
    createElement: (tag) => fakeElement(tag),
  };
}

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function view(data) {
  return historyView({
    doc: fakeDocument(),
    t,
    chapter: data,
    prediction: null,
    depth: () => 'explorer',
    markText: chapterMark,
  });
}

function allNodes(node) {
  return [node, ...node.children.flatMap(allNodes)];
}

test('the chapter kinds register the chapter 5 screens', () => {
  const kinds = readFileSync('src/ui/chapter-kinds.js', 'utf8');
  assert.ok(kinds.includes("'stern-gerlach': Object.freeze({ createRun: createSilverRun, createExplore: createMagnetsExplore, createPredict: createValuePredict, markText: chapterMark })"));
});

test('the open section shows the epilogue between the open problem and the next question', () => {
  const [open] = view(chapter).children.filter((node) => node.className === 'chapter-open');
  const tags = open.children.map((node) => `${node.tag}.${node.className || node.id}`);
  assert.deepEqual(tags.slice(0, 5), [
    'h2.',
    'article.chapter-open-item',
    'h3.chapter-epilogue-title',
    'article.chapter-epilogue',
    'h3.chapter-next',
  ]);
  assert.equal(open.children[2].textContent, 'chapter.epilogue{}');
  assert.equal(open.children[3].children[0].textContent, `${chapter.epilogue.key}{}`);
});

test('a chapter without an epilogue shows no epilogue', () => {
  const nodes = allNodes(view(chapter4));
  assert.ok(!nodes.some((node) => String(node.className).includes('chapter-epilogue')));
});

test('the chapter 5 stylesheet has the explore layout and the disabled bench buttons', () => {
  const css = readFileSync('css/stern-gerlach.css', 'utf8');
  assert.ok(css.includes('#explore-box:has(.ch05-drawing)'));
  assert.ok(css.includes('#ch05-add button { min-height: 48px;'));
  assert.ok(css.includes('#ch05-remove { min-height: 48px;'));
  assert.ok(css.includes("#ch05-remove[aria-disabled='true']"));
});

test('the add-a-magnet buttons wrap to a full row when the text is large', () => {
  const css = readFileSync('css/stern-gerlach.css', 'utf8');
  assert.ok(css.includes('#ch05-add button { min-height: 48px; flex: 1 1 10em; }'));
});

test('the chapter screen stays within 200 lines', () => {
  const screen = readFileSync('src/ui/chapter-screen.js', 'utf8');
  assert.ok(screen.split('\n').length <= 200);
});
