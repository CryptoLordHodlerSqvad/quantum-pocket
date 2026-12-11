import { RESET_MS, blend, easeOut, homeView, isChanged, pinch, turn, viewState } from './bench-view.js';

const DOUBLE_TAP_MIN_MS = 40;
const DOUBLE_TAP_MAX_MS = 300;
const DOUBLE_TAP_SLOP_PX = 48;

const unit = (value) => Math.min(1, Math.max(0, value));

export function createStageView({ win, element, benchScene, reducedMotion, reset }) {
  let view = homeView();
  let frameId = null;
  let lastEmpty = null;

  function apply() {
    const { width, height } = element.getBoundingClientRect();
    benchScene.setView({ ...view, width, height });
    reset.hidden = !isChanged(view);
  }

  function stopAnimation() {
    if (frameId !== null) win.cancelAnimationFrame(frameId);
    frameId = null;
  }

  function setHome() {
    view = homeView();
    apply();
  }

  function animateHome() {
    const from = view;
    const home = homeView();
    let start = null;
    const step = (now) => {
      start ??= now;
      const progress = (now - start) / RESET_MS;
      if (progress >= 1) {
        frameId = null;
        view = home;
      } else {
        frameId = win.requestAnimationFrame(step);
        view = blend(from, home, easeOut(progress));
      }
      apply();
    };
    frameId = win.requestAnimationFrame(step);
  }

  function goHome() {
    stopAnimation();
    if (reducedMotion() || !isChanged(view)) setHome();
    else animateHome();
  }

  function onTurn(dx) {
    stopAnimation();
    view = turn(view, dx);
    apply();
  }

  function onPinch(ratio, mx, my) {
    stopAnimation();
    const { left, top, width, height } = element.getBoundingClientRect();
    view = pinch(view, ratio, unit((mx - left) / width), unit((my - top) / height));
    apply();
  }

  function isDoubleTap(x, y, time) {
    if (!lastEmpty) return false;
    const gap = time - lastEmpty.time;
    const moved = Math.hypot(x - lastEmpty.x, y - lastEmpty.y);
    return gap >= DOUBLE_TAP_MIN_MS && gap <= DOUBLE_TAP_MAX_MS && moved <= DOUBLE_TAP_SLOP_PX;
  }

  function emptyTap(x, y, time) {
    if (isDoubleTap(x, y, time)) {
      lastEmpty = null;
      goHome();
    } else {
      lastEmpty = { x, y, time };
    }
  }

  function forgetTap() {
    lastEmpty = null;
  }

  function stop() {
    stopAnimation();
    forgetTap();
    view = homeView();
  }

  return Object.freeze({
    apply,
    goHome,
    setHome,
    onTurn,
    onPinch,
    emptyTap,
    forgetTap,
    stop,
    state: () => viewState(view),
  });
}
