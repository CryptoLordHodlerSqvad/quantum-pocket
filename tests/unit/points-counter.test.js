import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pointsInto, pointsText } from '../../src/ui/chapter-views.js';

function fakeDoc() {
  return {
    createElement(tag) {
      return {
        tagName: tag,
        className: '',
        textContent: '',
        children: [],
        append(...nodes) {
          this.children.push(...nodes);
        },
      };
    },
  };
}

function fakeNode() {
  return {
    ownerDocument: fakeDoc(),
    textContent: '',
    parts: null,
    replaceChildren(...nodes) {
      this.parts = nodes;
    },
  };
}

const t = (key, { params }) => `${params.count} points measured out of ${params.total}`;

test('pointsInto wraps the count in a reel between the surrounding text', () => {
  const node = fakeNode();
  pointsInto(node, t, 3, 8);
  assert.equal(node.parts.length, 3);
  assert.equal(node.parts[0], '');
  assert.equal(node.parts[2], ' points measured out of 8');
  const reel = node.parts[1];
  assert.equal(reel.className, 'count-reel');
  assert.equal(reel.children.length, 1);
  assert.equal(reel.children[0].className, 'count-digit');
  assert.equal(reel.children[0].textContent, '3');
});

test('pointsInto adds the roll class to the digit when asked', () => {
  const node = fakeNode();
  pointsInto(node, t, 3, 8, true);
  assert.equal(node.parts[1].children[0].className, 'count-digit roll');
});

test('pointsInto sets plain text when the number is not in the text', () => {
  const node = fakeNode();
  pointsInto(node, () => 'no number here', 3, 8);
  assert.equal(node.textContent, 'no number here');
  assert.equal(node.parts, null);
});

test('pointsInto parts concatenate to pointsText for counts 0, 1 and 8', () => {
  for (const shown of [0, 1, 8]) {
    const node = fakeNode();
    pointsInto(node, t, shown, 8);
    const [before, reel, after] = node.parts;
    const joined = before + reel.children[0].textContent + after;
    assert.equal(joined, pointsText(t, shown, 8));
  }
});
