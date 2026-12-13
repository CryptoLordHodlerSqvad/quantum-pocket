import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resumeStage } from '../../src/state/progress.js';

const source = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
const bodyOf = (name) => source.match(new RegExp(`function ${name}\\([^)]*\\) \\{.*?\\n  \\}`, 's'))?.[0] ?? '';

test('a locked prediction sends the question stages back to the bench', () => {
  for (const stage of ['predict', 'nature', 'verdict']) assert.equal(resumeStage(stage, true), 'bench', stage);
});

test('a locked prediction keeps the other stages as they are', () => {
  for (const stage of ['hypotheses', 'explore', 'history', 'read', 'bench']) assert.equal(resumeStage(stage, true), stage, stage);
});

test('an unlocked prediction sends nature and verdict to the question, and keeps predict', () => {
  assert.equal(resumeStage('nature', false), 'predict');
  assert.equal(resumeStage('verdict', false), 'predict');
  assert.equal(resumeStage('predict', false), 'predict');
});

test('retry keeps the prediction and replay clears it', () => {
  assert.ok(!bodyOf('retry').includes('prediction = null'));
  assert.ok(bodyOf('replay').includes('prediction = null'));
});

test('the prediction handler asks the question only before a prediction exists', () => {
  assert.ok(source.includes('prediction === null ? goTo(\'predict\') : enterNature()'));
});

test('open restores the prediction before resuming the stage', () => {
  const restore = source.indexOf('prediction = restoredPrediction(chapter, snapshot?.prediction ?? null);');
  const resume = source.indexOf('resumeStage(snapshot.stage, prediction !== null)');
  assert.ok(restore > 0 && resume > restore);
});

test('the chapter screen stays within its line cap', () => {
  assert.ok(source.split('\n').length <= 199);
});
