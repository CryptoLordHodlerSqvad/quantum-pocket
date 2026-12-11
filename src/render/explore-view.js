import { boxCorners, rotateCorner } from './bench-bounds.js';
import { fitToView } from './bench-layout.js';

export const CAVITY = Object.freeze({ radius: 0.35, length: 0.5, hole: 0.1575, rim: 0.03 });
export const EXPLORE_YAW = (25 * Math.PI) / 180;
export const EXPLORE_PITCH = (10 * Math.PI) / 180;

/** The 8 corners of the cavity box, rotated to the explore view. */
export function exploreCorners() {
  const { radius, length } = CAVITY;
  return boxCorners([-radius, -radius, -length / 2], [radius, radius, length / 2]).map((corner) =>
    rotateCorner(corner, EXPLORE_PITCH, EXPLORE_YAW),
  );
}

/** Scale that fits the cavity in the view; same camera model as fitToView. */
export function exploreScale(view) {
  return fitToView(exploreCorners(), view);
}
