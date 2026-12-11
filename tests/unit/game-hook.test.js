import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installGameHook } from '../../src/ui/game-hook.js';

function setup({ current = () => null, gl = null } = {}) {
  const win = {};
  const calls = [];
  let manual = false;
  const hook = installGameHook({
    win,
    revision: '187',
    shell: { state: () => ({ mainAction: 'X' }) },
    screens: { chapter: { state: () => ({ stage: 'read' }), advance: (ms) => calls.push(ms) } },
    current,
    gl,
    useManualTime: () => {
      manual = true;
    },
  });
  return { win, hook, calls, isManual: () => manual };
}

test('render_game_to_text reports the shell when no screen is open', () => {
  const { win } = setup();
  assert.deepEqual(JSON.parse(win.__game.render_game_to_text()), {
    screen: 'shell',
    three: '187',
    mainAction: 'X',
    render: null,
  });
});

test('render_game_to_text reports the open screen and advanceTime forwards ms', () => {
  const { win, calls, isManual } = setup({ current: () => 'chapter' });
  assert.deepEqual(JSON.parse(win.__game.render_game_to_text()), {
    screen: 'chapter',
    three: '187',
    stage: 'read',
    render: null,
  });
  const text = win.__game.advanceTime(16);
  assert.deepEqual(calls, [16]);
  assert.equal(isManual(), true);
  assert.equal(text, win.__game.render_game_to_text());
});

test('__game cannot be reassigned and is not enumerable', () => {
  const { win } = setup();
  assert.throws(() => {
    win.__game = {};
  }, TypeError);
  assert.equal(Object.keys(win).includes('__game'), false);
});

test('render field comes from gl.info()', () => {
  const { win } = setup({ gl: { info: () => ({ frame: 3 }) } });
  assert.deepEqual(JSON.parse(win.__game.render_game_to_text()).render, { frame: 3 });
});
