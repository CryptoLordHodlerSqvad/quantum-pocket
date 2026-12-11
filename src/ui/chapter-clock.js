let manualTime = false;

export function useManualTime() {
  manualTime = true;
}

export function isManualTime() {
  return manualTime;
}

export function createFrameLoop({ step, running, raf = requestAnimationFrame }) {
  let frameId = null;
  let lastTime = null;

  function schedule() {
    if (!manualTime && frameId === null && running()) frameId = raf(tick);
  }

  function tick(now) {
    frameId = null;
    if (manualTime) return;
    const elapsed = lastTime === null ? 0 : now - lastTime;
    lastTime = now;
    step(elapsed);
    if (running()) schedule();
    else lastTime = null;
  }

  function reset() {
    lastTime = null;
  }

  return Object.freeze({ schedule, reset });
}
