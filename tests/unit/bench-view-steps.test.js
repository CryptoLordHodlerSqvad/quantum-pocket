import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOME_YAW, homeView, turnStep, viewLimits, zoomStep } from '../../src/ui/bench-view.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('turnStep moves 15 degrees per tap in both directions', () => {
  near(turnStep(homeView(), 1).yaw, HOME_YAW + 15);
  near(turnStep(homeView(), -1).yaw, HOME_YAW - 15);
});

test('turnStep clamps at the yaw limits', () => {
  assert.equal(turnStep({ ...homeView(), yaw: 65 }, 1).yaw, 70);
  assert.equal(turnStep({ ...homeView(), yaw: -65 }, -1).yaw, -70);
});

test('turnStep keeps zoom, x and y unchanged', () => {
  const view = { yaw: 10, zoom: 2, x: 0.2, y: 0.1 };
  assert.deepEqual(turnStep(view, 1), { yaw: 25, zoom: 2, x: 0.2, y: 0.1 });
});

test('zoomStep moves 0.5 per tap from 1 to 2.5 and stops there', () => {
  let view = homeView();
  view = zoomStep(view, 1);
  assert.equal(view.zoom, 1.5);
  view = zoomStep(view, 1);
  assert.equal(view.zoom, 2);
  view = zoomStep(view, 1);
  assert.equal(view.zoom, 2.5);
  assert.equal(zoomStep(view, 1).zoom, 2.5);
  assert.equal(zoomStep(homeView(), -1).zoom, 1);
});

test('zoomStep zooms around the centre of the frame', () => {
  const view = zoomStep(homeView(), 1);
  near(view.x, 0.5 / 1 - 0.5 / 1.5);
  near(view.y, 0.5 / 1 - 0.5 / 1.5);
  const back = zoomStep(view, -1);
  near(back.x, 0);
  near(back.y, 0);
});

test('viewLimits reports the blocked steps', () => {
  assert.deepEqual(viewLimits(homeView()), { left: false, right: false, out: true, in: false });
  assert.deepEqual(viewLimits({ yaw: 70, zoom: 2.5, x: 0, y: 0 }), {
    left: false,
    right: true,
    out: false,
    in: true,
  });
  assert.equal(viewLimits({ yaw: -70, zoom: 1, x: 0, y: 0 }).left, true);
});
