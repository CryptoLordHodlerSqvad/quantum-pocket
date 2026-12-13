export const VIEW_YAW = -0.6;
export const VIEW_PITCH = 0.55;
export const MAX_SCALE = 1.5;
export const VIEW_MARGIN = 0.9;
export const FRAME_MARGIN = 0.92;
const FRAME_ROUNDS = 6;
const BISECT_STEPS = 40;

function isValidView({ aspect, halfHeight, distance }) {
  return (
    Number.isFinite(aspect) && aspect > 0 &&
    Number.isFinite(halfHeight) && halfHeight > 0 &&
    Number.isFinite(distance) && distance > 0
  );
}

function axisBound(coord, limit, z, distance) {
  const denominator = Math.abs(coord) * distance + limit * z;
  return denominator > 0 ? (limit * distance) / denominator : Infinity;
}

/**
 * Largest scale s (capped at MAX_SCALE) that keeps the scaled bench corners
 * inside the perspective view. Camera sits at distance on +z looking at the origin.
 */
export function fitToView(corners, { aspect, halfHeight, distance }) {
  const valid = isValidView({ aspect, halfHeight, distance });
  if (!valid || corners.length === 0) return 1;
  const limitX = aspect * halfHeight * VIEW_MARGIN;
  const limitY = halfHeight * VIEW_MARGIN;
  let scale = MAX_SCALE;
  for (const [x, y, z] of corners) {
    scale = Math.min(
      scale,
      axisBound(x, limitX, z, distance),
      axisBound(y, limitY, z, distance),
    );
  }
  return scale;
}

function projectCorner([x, y, z], scale, [ox, oy], { aspect, halfHeight, distance }) {
  const depth = distance - scale * z;
  if (depth <= 0) return [Infinity, Infinity];
  const perspective = distance / depth;
  return [
    ((scale * x + ox) * perspective) / (halfHeight * aspect),
    ((scale * y + oy) * perspective) / halfHeight,
  ];
}

function fitsFrame(corners, scale, offset, view) {
  return corners.every((corner) =>
    projectCorner(corner, scale, offset, view).every((p) => Math.abs(p) <= FRAME_MARGIN),
  );
}

function largestFrameScale(corners, offset, view) {
  if (fitsFrame(corners, MAX_SCALE, offset, view)) return MAX_SCALE;
  let low = 0;
  let high = MAX_SCALE;
  for (let i = 0; i < BISECT_STEPS; i++) {
    const mid = (low + high) / 2;
    if (fitsFrame(corners, mid, offset, view)) low = mid;
    else high = mid;
  }
  return low;
}

function centreOffset(corners, scale, offset, view) {
  const points = corners.map((corner) => projectCorner(corner, scale, offset, view));
  const us = points.map(([u]) => u);
  const vs = points.map(([, v]) => v);
  const uCentre = (Math.min(...us) + Math.max(...us)) / 2;
  const vCentre = (Math.min(...vs) + Math.max(...vs)) / 2;
  return [
    offset[0] - uCentre * view.halfHeight * view.aspect,
    offset[1] - vCentre * view.halfHeight,
  ];
}

/**
 * Scale and screen offset that centre the bench corners in the view and fill
 * up to FRAME_MARGIN of it. Same camera model as fitToView.
 */
export function frameView(corners, view) {
  if (!isValidView(view) || corners.length === 0) return { scale: 1, offset: [0, 0] };
  let offset = [0, 0];
  let scale = 1;
  for (let round = 0; round < FRAME_ROUNDS; round++) {
    scale = largestFrameScale(corners, offset, view);
    offset = centreOffset(corners, scale, offset, view);
  }
  return { scale, offset };
}

function placeLook(slots, lit, place) {
  if (typeof slots[place] === 'string' && slots[place] !== '') return 'mounted';
  return lit.includes(place) ? 'lit' : 'ghost';
}

export function placeLooks(slots, places, lit = []) {
  return Object.fromEntries(places.map((place) => [place, placeLook(slots, lit, place)]));
}

/**
 * Which models to show: a place's own target yields to a variant mounted on it,
 * and a variant is shown only when some place holds its instrument.
 */
export function modelVisibility(slots, places, variantIds) {
  const mounted = Object.values(slots);
  return {
    targets: Object.fromEntries(
      places.map((place) => [place, !variantIds.includes(slots[place])]),
    ),
    variants: Object.fromEntries(variantIds.map((id) => [id, mounted.includes(id)])),
  };
}
