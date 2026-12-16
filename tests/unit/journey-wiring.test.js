import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mainActionFor } from '../../src/ui/chapter-actions.js';

test('the history main action opens the journey when it is wired', () => {
  const run = { paused: false, verdict: null };
  const toJourney = () => {};
  const toTimeline = () => {};
  assert.deepEqual(mainActionFor('history', run, { replay: () => {}, toForward: null, toTimeline, toJourney }), {
    key: 'action.journey',
    handler: toJourney,
  });
  const timeline = mainActionFor('history', run, { replay: () => {}, toForward: null, toTimeline, toJourney: null });
  assert.deepEqual(timeline, { key: 'action.timeline', handler: toTimeline });
});

test('chapter screen wires the journey forward to onJourney', async () => {
  const source = await readFile(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
  assert.ok(source.includes('toJourney: onJourney,'));
  assert.ok(source.includes('onJourney = null'));
  assert.ok(source.includes("toForward: forward.kind === 'open' ? () => onForward(forward.id) : null"));
  assert.ok(source.includes("toTimeline: forward.kind === 'open' ? null : exit"));
});

test('main.js opens the end screen from the journey and the home entry', async () => {
  const source = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.ok(source.includes('forward: forwardOf(registry, CHAPTER),'));
  assert.ok(source.includes('onJourney: journeyForward(progress, playable.map((entry) => entry.id), CHAPTER) ? () => { ending = true; screens.chapter.exit(); } : null,'));
  assert.ok(source.includes('openEnd: () => openScreen(\'end\'),'));
  assert.ok(source.includes('createEndScreen('));
});

test('home builds the journey entry and shows it when earned', async () => {
  const source = await readFile(new URL('../../src/ui/home.js', import.meta.url), 'utf8');
  assert.ok(source.includes("'journey-entry'"));
  assert.ok(source.includes('isJourneyEarned('));
});
