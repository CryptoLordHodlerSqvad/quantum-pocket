import { RIGIDITY_CM_GAUSS_PER_MEV } from '../engine/cloud-chamber.js';
import {
  momentumAbove,
  radiusAboveCm,
  radiusBelowCm,
  trackPath,
} from './ch09-track.js';

export const READINGS = Object.freeze({
  1: Object.freeze({ charge: -1, direction: -1 }),
  2: Object.freeze({ charge: 1, direction: 1 }),
});
export const TRACK_SENSE = 1;
export const SAME_TOLERANCE_CM = 0.5;
export const STEP_LAWS = Object.freeze(['reading', 'same']);

export function senseOf(reading) {
  if (!Object.hasOwn(READINGS, reading)) {
    throw new RangeError(`unknown reading: ${reading}`);
  }
  const { charge, direction } = READINGS[reading];
  return charge * direction;
}

function mirroredX(path) {
  return Object.freeze(path.map((p) => Object.freeze({ x: -p.x, y: p.y })));
}

export function readingPath(chapter) {
  const path = trackPath(chapter);
  if (senseOf(chapter.experiment.reading) === TRACK_SENSE) return path;
  return mirroredX(path);
}

export function samePath(chapter) {
  const rigidity = momentumAbove(chapter) * RIGIDITY_CM_GAUSS_PER_MEV;
  return trackPath({
    ...chapter,
    experiment: { ...chapter.experiment, hRhoBelowGaussCm: rigidity },
  });
}

const CURVES = Object.freeze({ reading: readingPath, same: samePath });

export function stepCurve(chapter, law) {
  return CURVES[law](chapter);
}

function readingJudge(chapter) {
  const sense = senseOf(chapter.experiment.reading);
  return { holds: sense === TRACK_SENSE, worst: Object.freeze({ sense }) };
}

function sameJudge(chapter) {
  const below = radiusBelowCm(chapter);
  const above = radiusAboveCm(chapter);
  return {
    holds: Math.abs(below - above) <= SAME_TOLERANCE_CM,
    worst: Object.freeze({ below, above }),
  };
}

const JUDGES = Object.freeze({ reading: readingJudge, same: sameJudge });

export function stepJudge(chapter, law) {
  return JUDGES[law](chapter);
}
