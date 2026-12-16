import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createChapterHeader } from '../../src/ui/chapter-header.js';

function fakeElement(tag) {
  return {
    tag,
    children: [],
    id: '',
    className: '',
    textContent: '',
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener() {},
  };
}

const doc = { createElement: fakeElement };
const t = (key, o) => key + JSON.stringify(o?.params ?? {});
const picker = { label: () => fakeElement('label') };

function stepLineAfter(chapter, stage, tried = []) {
  const header = createChapterHeader({ doc, t, chapter, picker, onBack() {} });
  header.update(stage, tried);
  return header.element.children[2].children[0].textContent;
}

test('the hypotheses stage of a stepped chapter shows the bench stage', () => {
  const chapter = { id: 'ch01', title: { key: 'ch01.title' }, steps: [] };
  assert.equal(stepLineAfter(chapter, 'hypotheses', []), stepLineAfter(chapter, 'bench', []));
});

test('the hypotheses stage of a chapter without steps shows the read stage when nothing is tried', () => {
  const chapter = { id: 'ch01', title: { key: 'ch01.title' } };
  assert.equal(stepLineAfter(chapter, 'hypotheses', []), stepLineAfter(chapter, 'read', []));
});

test('steps view falls back to the first depth when none is set', () => {
  const source = readFileSync(new URL('../../src/ui/steps-view.js', import.meta.url), 'utf8');
  assert.match(source, /\?\? DEPTHS\[0\]/);
});

test('the step chart has a fixed height', () => {
  const source = readFileSync(new URL('../../src/ui/steps-chart.js', import.meta.url), 'utf8');
  assert.match(source, /220/);
});

test('the step stamp does not stretch inside the steps column', () => {
  const css = readFileSync(new URL('../../css/steps.css', import.meta.url), 'utf8');
  assert.match(css, /#steps \{[^}]*\}\s*#steps \.chapter-stamp \{ align-self: flex-start; \}/);
});
