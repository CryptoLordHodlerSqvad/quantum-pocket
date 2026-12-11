export const IDLE_DELAY = 20000;

export function createIdleTimer({
  onIdle,
  manual,
  delay = IDLE_DELAY,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) {
  let handle = null;
  let armed = false;
  let elapsed = 0;

  function clearReal() {
    if (handle !== null) clearTimer(handle);
    handle = null;
  }

  function fire() {
    clearReal();
    armed = false;
    onIdle();
  }

  function arm() {
    clearReal();
    armed = true;
    elapsed = 0;
    handle = setTimer(() => {
      handle = null;
      if (!manual()) fire();
    }, delay);
  }

  function stop() {
    clearReal();
    armed = false;
  }

  function advance(ms) {
    if (!armed || !manual()) return;
    elapsed += ms;
    if (elapsed >= delay) fire();
  }

  return Object.freeze({ arm, stop, advance, armed: () => armed });
}
