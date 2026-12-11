import { boxCorners, rotateCorner } from './bench-bounds.js';
import { fitToView } from './bench-layout.js';

export const CAVITY = Object.freeze({ radius: 0.7, length: 1, hole: 0.315, rim: 0.06 });
export const EXPLORE_YAW = (25 * Math.PI) / 180;
export const EXPLORE_PITCH = (10 * Math.PI) / 180;
export const EXPLORE_DROP = 0.2;

/** Vertical offset that lowers the model by a tenth of the frame height. */
export function exploreOffsetY(halfHeight) {
  return -EXPLORE_DROP * halfHeight;
}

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
