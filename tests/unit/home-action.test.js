import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mainActionKey } from '../../src/ui/home.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('main action starts a new chapter when there is no saved progress', () => {
  assert.equal(mainActionKey(null), 'action.start');
});

test('main action resumes a chapter that is not finished', () => {
  for (const stage of ['read', 'bench', 'explore']) {
    assert.equal(mainActionKey({ stage }), 'action.resume');
  }
});

test('main action explores a finished chapter', () => {
  assert.equal(mainActionKey({ stage: 'history' }), 'action.explore');
});

test('home renders the labs row with the lab and qubit entries', () => {
  const home = read('../../src/ui/home.js');
  for (const id of ['lab-entry', 'qubit-entry', 'home-labs']) assert.ok(home.includes(id), id);
  assert.ok(!home.includes('hideMainAction'));
});

test('main opens explore for a finished chapter', () => {
  assert.ok(read('../../src/main.js').includes("stage: 'explore'"));
});

test('shell menu is no longer a fixed overlay', () => {
  const base = read('../../css/base.css');
  const rule = base.slice(base.indexOf('#shell-menu {'), base.indexOf('}', base.indexOf('#shell-menu {')));
  assert.ok(!rule.includes('position: fixed'));
});

test('home css stacks the menu and pushes the labs row to the bottom', () => {
  const home = read('../../css/home.css');
  assert.ok(home.includes('#home-labs') && home.includes('margin-top: auto'));
  assert.ok(home.includes('#shell-menu') && home.includes('flex-direction: column'));
});
