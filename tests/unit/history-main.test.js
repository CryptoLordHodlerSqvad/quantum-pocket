import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { historyView, chapterMark } from '../../src/ui/chapter-history.js';
import { mainActionFor } from '../../src/ui/chapter-actions.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch05.json', import.meta.url), 'utf8'));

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

const t = (key) => key;

function view(forward, onReplay = () => {}) {
  return historyView({
    doc: fakeDocument(),
    t,
    chapter,
    prediction: null,
    depth: () => 'explorer',
    markText: chapterMark,
    forward,
    onReplay,
  });
}

function allNodes(node) {
  return [node, ...node.children.flatMap(allNodes)];
}

const FORWARDS = [{ kind: 'open', id: 'ch06' }, { kind: 'coming' }, { kind: 'end' }];

test('the history main action goes forward when an open target exists', () => {
  const run = { paused: false, verdict: null };
  const toForward = () => {};
  const toTimeline = () => {};
  assert.deepEqual(mainActionFor('history', run, { replay: () => {}, toForward, toTimeline }), {
    key: 'action.forward',
    handler: toForward,
  });
  const timeline = mainActionFor('history', run, { replay: () => {}, toForward: null, toTimeline });
  assert.deepEqual(timeline, { key: 'action.timeline', handler: toTimeline });
});

test('every forward state ends the history page with exactly one replay button', () => {
  for (const forward of FORWARDS) {
    let calls = 0;
    const root = view(forward, () => { calls += 1; });
    const section = root.children.find((node) => node.className === 'chapter-open');
    const replays = allNodes(root).filter((node) => node.id === 'chapter-replay');
    assert.equal(replays.length, 1, forward.kind);
    const [replay] = replays;
    assert.equal(replay.tag, 'button');
    assert.equal(replay.type, 'button');
    assert.equal(replay.textContent, 'action.replay');
    assert.equal(section.children.at(-1), replay);
    replay.listener();
    assert.equal(calls, 1);
  }
});

test('chapter screen wires the main action and replay to the history view', () => {
  const source = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
  assert.ok(source.includes("toForward: forward.kind === 'open' ? () => onForward(forward.id) : null"));
  assert.ok(source.includes("toTimeline: forward.kind === 'open' ? null : exit"));
  assert.ok(source.includes('onReplay: replay'));
});
