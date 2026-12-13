import { test } from 'node:test';
import assert from 'node:assert/strict';
import { screenState } from '../../src/ui/chapter-state.js';

function fixture() {
  const tried = ['wien'];
  const result = screenState({
    chapter: { id: 'ch01' },
    stage: 'bench',
    hypothesis: 'wien',
    prediction: null,
    tried,
    total: 9,
    run: { state: () => ({ points: 3, paused: false, measured: [1], verdict: null }) },
    explore: { state: () => ({ e: 1 }) },
    bench: { state: () => ({ b: 1 }) },
    aid: { state: () => ({ a: 1 }) },
    notes: { state: () => ({ n: 1 }) },
    idle: { state: () => false },
  });
  return { tried, result };
}

test('screenState keeps the key order of the chapter state', () => {
  const { result } = fixture();
  assert.deepEqual(Object.keys(result), ['chapter', 'stage', 'hypothesis', 'prediction', 'tried', 'points', 'total', 'paused', 'measured', 'verdict', 'explore', 'bench', 'aid', 'notebook', 'idle', 'characters']);
});

test('screenState carries the chapter, run, notebook and aid values', () => {
  const { result } = fixture();
  assert.equal(result.chapter, 'ch01');
  assert.equal(result.points, 3);
  assert.deepEqual(result.notebook, { n: 1 });
  assert.deepEqual(result.aid, { a: 1 });
});

test('screenState returns a copy of tried', () => {
  const { tried, result } = fixture();
  result.tried.push('extra');
  assert.equal(tried.length, 1);
});

test('screenState takes the total from the chapter kind when none is passed', () => {
  const result = screenState({
    chapter: { id: 'ch01', engine: 'radiation', experiment: { temperatures: [1, 2, 3] } },
    stage: 'read',
    hypothesis: null,
    prediction: null,
    tried: [],
    run: { state: () => ({ points: 0, paused: false, measured: [], verdict: null }) },
    explore: { state: () => ({}) },
    bench: { state: () => ({}) },
    aid: { state: () => ({}) },
    notes: { state: () => ({}) },
    idle: { state: () => false },
  });
  assert.equal(result.total, 3);
});
