import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mainActionFor } from '../../src/ui/chapter-actions.js';

test('history stage offers replay as main action', () => {
  const replay = () => {};
  const action = mainActionFor('history', { paused: false, verdict: null }, { replay });
  assert.equal(action.key, 'action.replay');
  assert.equal(action.handler, replay);
});

test('chapter screen remembers finished and defines replay', () => {
  const source = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
  assert.ok(source.includes("if (next === 'history') finished = true"));
  assert.ok(source.includes('function replay()'));
  const snapshotBody = source.slice(source.indexOf('snapshot() {'), source.indexOf('close() {'));
  assert.ok(snapshotBody.includes('finished,'));
});
