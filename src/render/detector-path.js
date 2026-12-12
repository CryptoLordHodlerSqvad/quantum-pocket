/**
 * Plan of the residual-ray box after Rubens and Kurlbaum, Ann. Phys. 4, 649 (1901), Fig. 1,
 * mirrored so the condensing mirror stands by the far wall: [x, z] in case units, entrance at the origin.
 */
export const DETECTOR_PATH = Object.freeze([
  { kind: 'entrance', at: [0, 0] },
  { kind: 'plate', at: [0.18, 0] },
  { kind: 'plate', at: [0.14, -0.19] },
  { kind: 'plate', at: [0.37, 0.1] },
  { kind: 'mirror', at: [0.55, -0.37] },
  { kind: 'plate', at: [0.75, 0.03] },
  { kind: 'thermopile', at: [0.82, -0.32] },
]);

function unitToward([fromX, fromZ], [toX, toZ]) {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const length = Math.hypot(dx, dz);
  return [dx / length, dz / length];
}

/** Rotation about y that turns the local +x axis to the plan direction [dx, dz]. */
export function yawToward([dx, dz]) {
  return Math.atan2(-dz, dx);
}

function faceNormal(previous, here, next) {
  const [backX, backZ] = unitToward(here, previous);
  const [onX, onZ] = unitToward(here, next);
  return [backX + onX, backZ + onZ];
}

function stationYaw(index) {
  const here = DETECTOR_PATH[index].at;
  const previous = DETECTOR_PATH[index - 1].at;
  const next = DETECTOR_PATH[index + 1]?.at;
  return yawToward(next ? faceNormal(previous, here, next) : unitToward(here, previous));
}

/** Each station after the entrance with the yaw that faces its +x side along the beam. */
export function detectorStations() {
  return DETECTOR_PATH.slice(1).map((station, offset) => ({
    ...station,
    yaw: stationYaw(offset + 1),
  }));
}
