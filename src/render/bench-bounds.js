import { VIEW_PITCH } from './bench-layout.js';

/** The 8 corners of the box spanned by min and max, as [x, y, z] arrays. */
export function boxCorners([minX, minY, minZ], [maxX, maxY, maxZ]) {
  const corners = [];
  for (const x of [minX, maxX]) {
    for (const y of [minY, maxY]) {
      for (const z of [minZ, maxZ]) {
        corners.push([x, y, z]);
      }
    }
  }
  return corners;
}

/** Rotate a point about y by yaw, then about x by pitch (Object3D XYZ order). */
export function rotateCorner([x, y, z], pitch, yaw) {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const yawX = x * cosYaw + z * sinYaw;
  const yawZ = -x * sinYaw + z * cosYaw;
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  return [yawX, y * cosPitch - yawZ * sinPitch, y * sinPitch + yawZ * cosPitch];
}

/** Corners of the box at the bench view pitch and the given yaw, centred on their mean. */
export function rotatedBounds(min, max, yaw) {
  const points = boxCorners(min, max).map((corner) => rotateCorner(corner, VIEW_PITCH, yaw));
  const sum = points.reduce((total, [x, y, z]) => [total[0] + x, total[1] + y, total[2] + z], [0, 0, 0]);
  const centre = sum.map((value) => value / points.length);
  const corners = points.map(([x, y, z]) => [x - centre[0], y - centre[1], z - centre[2]]);
  return { centre, corners };
}
