import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStageView } from '../../src/ui/bench-stage-view.js';
import { HOME_YAW } from '../../src/ui/bench-view.js';

function fakeWindow() {
  let pending = null;
  return {
    requestAnimationFrame(cb) {
      pending = cb;
      return 1;
    },
    cancelAnimationFrame() {
      pending = null;
    },
    runFrame(time) {
      const cb = pending;
      pending = null;
      cb(time);
    },
  };
}

function setup(reduced) {
  const win = fakeWindow();
  const element = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 150 }) };
  const views = [];
  const benchScene = { setView: (view) => views.push(view) };
  const updates = [];
  const buttons = { update: (view) => updates.push(view) };
  const stage = createStageView({ win, element, benchScene, reducedMotion: () => reduced, buttons });
  return { win, stage, updates };
}

test('a nudge under reduced motion moves to the next step at once', () => {
  const { stage, updates } = setup(true);
  stage.nudge('right');
  assert.ok(Math.abs(stage.state().yaw - (HOME_YAW + 15)) < 0.11);
  assert.ok(Math.abs(updates.at(-1).yaw - (HOME_YAW + 15)) < 1e-9);
});

test('taps in a row add up on the target, not on the half-way view', () => {
  const { win, stage } = setup(false);
  stage.nudge('right');
  stage.nudge('right');
  win.runFrame(0);
  win.runFrame(1000);
  assert.ok(Math.abs(stage.state().yaw - (HOME_YAW + 30)) < 0.11);
});

test('zooming in three times under reduced motion reaches the zoom limit', () => {
  const { stage, updates } = setup(true);
  stage.nudge('in');
  stage.nudge('in');
  stage.nudge('in');
  assert.equal(stage.state().zoom, 2.5);
  assert.equal(updates.at(-1).zoom, 2.5);
});

test('a left nudge turns back one step and an out nudge undoes an in', () => {
  const { stage } = setup(true);
  stage.nudge('left');
  assert.ok(Math.abs(stage.state().yaw - (HOME_YAW - 15)) < 0.11);
  stage.nudge('in');
  stage.nudge('out');
  assert.equal(stage.state().zoom, 1);
});

test('going home after a nudge under reduced motion restores the home yaw', () => {
  const { stage } = setup(true);
  stage.nudge('right');
  stage.goHome();
  assert.ok(Math.abs(stage.state().yaw - HOME_YAW) < 0.11);
});

test('two empty taps within the double tap window bring the view home', () => {
  const { stage } = setup(true);
  stage.nudge('right');
  stage.emptyTap(10, 10, 0);
  stage.emptyTap(10, 10, 200);
  assert.equal(stage.state().changed, false);
});

test('a turn between two quick empty taps keeps the view turned', () => {
  const { stage } = setup(true);
  stage.emptyTap(10, 10, 0);
  stage.onTurn(40);
  const turned = stage.state().yaw;
  stage.emptyTap(10, 10, 200);
  assert.equal(stage.state().yaw, turned);
  assert.equal(stage.state().changed, true);
});

test('a pinch between two quick empty taps keeps the view zoomed', () => {
  const { stage } = setup(true);
  stage.emptyTap(10, 10, 0);
  stage.onPinch(2, 150, 75);
  const zoomed = stage.state().zoom;
  stage.emptyTap(10, 10, 200);
  assert.equal(stage.state().zoom, zoomed);
  assert.equal(stage.state().changed, true);
});
