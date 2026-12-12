const NATURE_HEIGHT = 240;
const NATURE_HEIGHT_TALL = 300;
const TALL_VIEWPORT = 760;

export function sameCurve(chosen, ghost) {
  return Boolean(ghost) && ghost.formula === chosen.formula;
}

export function natureHeight(viewportHeight) {
  return viewportHeight >= TALL_VIEWPORT ? NATURE_HEIGHT_TALL : NATURE_HEIGHT;
}
