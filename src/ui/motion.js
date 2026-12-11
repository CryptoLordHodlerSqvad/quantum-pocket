const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

export function createMotion({ doc, win, forced }) {
  const media = typeof win.matchMedia === 'function' ? win.matchMedia(REDUCE_QUERY) : null;
  let forcedMode = forced;

  function system() {
    return media ? media.matches === true : false;
  }

  function reduced() {
    return system() || forcedMode === 'reduce';
  }

  function apply() {
    if (reduced()) {
      doc.documentElement.dataset.motion = 'reduce';
    } else {
      delete doc.documentElement.dataset.motion;
    }
  }

  function set(next) {
    forcedMode = next;
    apply();
  }

  apply();
  if (media && typeof media.addEventListener === 'function') {
    media.addEventListener('change', apply);
  }

  return Object.freeze({ system, reduced, set });
}
