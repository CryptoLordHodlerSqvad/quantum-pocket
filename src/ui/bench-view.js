import { VIEW_PITCH, VIEW_YAW } from '../render/bench-layout.js';

export const DEG_PER_PX = 0.4;
export const YAW_MIN = -70;
export const YAW_MAX = 70;
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 2.5;
export const HOME_YAW = (VIEW_YAW * 180) / Math.PI;
export const RESET_MS = 250;
export const TURN_STEP = 15;
export const ZOOM_STEP = 0.5;
export const NUDGE_MS = 150;

const CHANGED_YAW = 2;
const CHANGED_ZOOM = 1.05;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function maxOffset(zoom) {
  return 1 - 1 / zoom;
}

/** Start view: bench at its home yaw, no zoom, full frame. */
export function homeView() {
  return { yaw: HOME_YAW, zoom: 1, x: 0, y: 0 };
}

/** Turn the bench by dx pixels of finger movement, yaw only, clamped to the limits. */
export function turn(view, dx) {
  return { ...view, yaw: clamp(view.yaw + dx * DEG_PER_PX, YAW_MIN, YAW_MAX) };
}

/**
 * Zoom by ratio around the fingers' midpoint (u, v, fractions of the frame),
 * keeping the point under the midpoint in place.
 */
export function pinch(view, ratio, u, v) {
  const zoom = clamp(view.zoom * ratio, ZOOM_MIN, ZOOM_MAX);
  return {
    ...view,
    zoom,
    x: clamp(view.x + u / view.zoom - u / zoom, 0, maxOffset(zoom)),
    y: clamp(view.y + v / view.zoom - v / zoom, 0, maxOffset(zoom)),
  };
}

/** Turn the bench one step: dir -1 turns left, 1 turns right. */
export function turnStep(view, dir) {
  return { ...view, yaw: clamp(view.yaw + dir * TURN_STEP, YAW_MIN, YAW_MAX) };
}

/** Zoom one step around the centre of the frame: dir -1 zooms out, 1 zooms in. */
export function zoomStep(view, dir) {
  const zoom = clamp(view.zoom + dir * ZOOM_STEP, ZOOM_MIN, ZOOM_MAX);
  return pinch(view, zoom / view.zoom, 0.5, 0.5);
}

/** Which further steps are blocked: left and right by yaw, out and in by zoom. */
export function viewLimits(view) {
  return {
    left: view.yaw <= YAW_MIN,
    right: view.yaw >= YAW_MAX,
    out: view.zoom <= ZOOM_MIN,
    in: view.zoom >= ZOOM_MAX,
  };
}

export function isChanged(view) {
  return Math.abs(view.yaw - HOME_YAW) >= CHANGED_YAW || view.zoom >= CHANGED_ZOOM;
}

function lerp(a, b, k) {
  return a * (1 - k) + b * k;
}

export function easeOut(t) {
  const c = clamp(t, 0, 1);
  return 1 - (1 - c) ** 3;
}

/** Interpolate every field of two views by k in 0..1. */
export function blend(from, to, k) {
  return {
    yaw: lerp(from.yaw, to.yaw, k),
    zoom: lerp(from.zoom, to.zoom, k),
    x: lerp(from.x, to.x, k),
    y: lerp(from.y, to.y, k),
  };
}

/** Readable snapshot of the view for the test hook. */
export function viewState(view) {
  const pitch = (VIEW_PITCH * 180) / Math.PI;
  return {
    yaw: Math.round(view.yaw * 10) / 10,
    pitch: Math.round(pitch * 10) / 10,
    zoom: Math.round(view.zoom * 100) / 100,
    changed: isChanged(view),
  };
}
