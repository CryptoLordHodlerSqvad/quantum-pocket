/**
 * Schedules at most one animation frame at a time and draws only when requested.
 * @param {{ draw: () => void, raf: (cb: () => void) => unknown, doc: Document }} deps
 * @returns {Readonly<{ requestRender: () => void, frames: () => number }>}
 */
export function createOnDemand({ draw, raf, doc }) {
  let pending = false;
  let frameCount = 0;

  function tick() {
    pending = false;
    if (doc.hidden) return;
    draw();
    frameCount += 1;
  }

  function requestRender() {
    if (pending) return;
    pending = true;
    raf(tick);
  }

  doc.addEventListener('visibilitychange', () => {
    if (!doc.hidden) requestRender();
  });

  return Object.freeze({
    requestRender,
    frames: () => frameCount,
  });
}
