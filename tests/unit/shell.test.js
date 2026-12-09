import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createShell } from '../../src/ui/shell.js';

function fakeDocument() {
  const elements = {
    scene: { id: 'scene' },
    'main-action': { id: 'main-action', hidden: true, textContent: '', onclick: 'unset' },
  };
  return { getElementById: (id) => elements[id] };
}

test('shell starts with no main action when the button is hidden', () => {
  const shell = createShell(fakeDocument());
  assert.deepEqual(shell.state(), { mainAction: null });
  assert.equal(shell.canvas.id, 'scene');
});

test('setMainAction shows the button with the given label and handler', () => {
  const doc = fakeDocument();
  const shell = createShell(doc);
  const onTap = () => {};
  shell.setMainAction('x', onTap);
  const button = doc.getElementById('main-action');
  assert.equal(button.textContent, 'x');
  assert.equal(button.hidden, false);
  assert.equal(button.onclick, onTap);
  assert.deepEqual(shell.state(), { mainAction: 'x' });
});

test('hideMainAction hides the button and clears its handler', () => {
  const doc = fakeDocument();
  const shell = createShell(doc);
  shell.setMainAction('x', () => {});
  shell.hideMainAction();
  const button = doc.getElementById('main-action');
  assert.equal(button.hidden, true);
  assert.equal(button.onclick, null);
  assert.deepEqual(shell.state(), { mainAction: null });
});

test('the shell object is frozen', () => {
  const shell = createShell(fakeDocument());
  assert.equal(Object.isFrozen(shell), true);
});

test('shell.js source has no line comments', async () => {
  const source = await readFile(new URL('../../src/ui/shell.js', import.meta.url), 'utf8');
  assert.equal(source.split('\n').some((line) => line.startsWith('//')), false);
});
