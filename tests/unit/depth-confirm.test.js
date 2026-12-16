import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { mainActionFor } from '../../src/ui/chapter-actions.js';
import { DEPTHS } from '../../src/i18n/t.js';

const handlers = { toHypotheses() {} };
const run = { paused: false, verdict: { holds: true } };

test('the read stage names the highlighted depth on its main button', () => {
  const action = mainActionFor('read', run, handlers, false, 'explorer');
  assert.equal(action.key, 'action.playAs');
  assert.equal(action.depth, 'explorer');
  assert.equal(action.handler, handlers.toHypotheses);
});

test('the read stage keeps "What was known" once a depth is chosen', () => {
  const action = mainActionFor('read', run, handlers, false, null);
  assert.equal(action.key, 'action.known');
  assert.equal(action.depth, undefined);
  assert.equal(action.handler, handlers.toHypotheses);
});

test('the default highlighted depth is the first entry of DEPTHS', () => {
  assert.equal(DEPTHS[0], 'explorer');
});

for (const lang of ['it', 'en']) {
  test(`action.playAs in ${lang} carries the {depth} placeholder`, async () => {
    const ui = JSON.parse(await readFile(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));
    assert.ok(ui['action.playAs'].includes('{depth}'));
  });
}
