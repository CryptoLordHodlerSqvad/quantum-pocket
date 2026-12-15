import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AID_TOP, aidLevel } from '../../src/game/aid-ladder.js';

test('the aid level counts useless outcomes', () => {
  assert.equal(aidLevel([]), 0);
  assert.equal(aidLevel(['wien']), 1);
  assert.equal(aidLevel(['wien', 'wien']), 2);
});

test('the aid level stops at the top rung', () => {
  assert.equal(aidLevel(['wien', 'wien', 'wien']), 3);
  assert.equal(aidLevel(['wien', 'wien', 'wien', 'wien', 'wien']), 3);
  assert.equal(AID_TOP, 3);
});
