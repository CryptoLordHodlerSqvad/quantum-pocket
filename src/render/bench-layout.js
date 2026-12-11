export const VIEW_YAW = -0.6;
export const VIEW_PITCH = 0.55;
export const BENCH_HALF_WIDTH = 1.7;
export const MAX_SCALE = 1.5;
export const VIEW_MARGIN = 0.9;

export function fitScale(aspect, halfHeight) {
  if (!Number.isFinite(aspect) || aspect <= 0) return 1;
  return Math.min(1, (aspect * halfHeight) / BENCH_HALF_WIDTH);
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
  const valid =
    Number.isFinite(aspect) && aspect > 0 &&
    Number.isFinite(halfHeight) && halfHeight > 0 &&
    Number.isFinite(distance) && distance > 0;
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

export function placeLooks(slots, places) {
  return Object.fromEntries(
    places.map((place) => [
      place,
      typeof slots[place] === 'string' && slots[place] !== '' ? 'mounted' : 'ghost',
    ]),
  );
}
