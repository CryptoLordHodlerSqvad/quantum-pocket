import {
  chamberRadiusCm,
  droplets,
  hypothesisPath,
  momentumAbove,
  momentumBelow,
  protonKineticMeV,
  protonRangeCm,
  radiusAboveCm,
  radiusBelowCm,
} from './ch09-track.js';
import { STEP_LAWS, stepCurve, stepJudge } from './ch09-steps.js';

export const VIEW_HALF_CM = 7.5;
export const THUMB_ASPECT = 2.23;
export const THUMB_HEIGHT = 180;
const ARROW_FROM = 20;
const ARROW_TO = 28;
export const MEASUREMENTS = Object.freeze(['below', 'above', 'length']);

export function measurements(chapter) {
  return Object.freeze(
    [
      { id: 'below', value: radiusBelowCm(chapter) },
      { id: 'above', value: radiusAboveCm(chapter) },
      { id: 'length', value: chapter.experiment.trackAboveCm },
    ].map((item) => Object.freeze(item)),
  );
}

export function valueOf(measured, id) {
  const item = measured.find((m) => m.id === id);
  return item ? item.value : null;
}

export function answer(chapter, measured) {
  const length = valueOf(measured, 'length');
  if (!Number.isFinite(length)) return null;
  return { value: length, error: null, params: {} };
}

export function momenta(chapter) {
  const below = momentumBelow(chapter);
  const above = momentumAbove(chapter);
  return Object.freeze({ below, above, gain: below - above });
}

export function protonGap(chapter, length) {
  const range = protonRangeCm(chapter);
  return Object.freeze({
    kinetic: protonKineticMeV(chapter),
    range,
    length,
    times: length / range,
  });
}

function holdsFor(id, exitAbove, length, range) {
  if (id === 'electron') return !exitAbove;
  if (id === 'positive') return exitAbove && length > range;
  if (id === 'proton') return exitAbove && length <= range;
  return false;
}

export function judge(chapter, measured, hypothesis) {
  if (STEP_LAWS.includes(hypothesis)) return stepJudge(chapter, hypothesis);
  const below = valueOf(measured, 'below');
  const above = valueOf(measured, 'above');
  const length = valueOf(measured, 'length');
  const complete = [below, above, length].every(Number.isFinite);
  const exitAbove = above < below;
  const range = protonRangeCm(chapter);
  const holds = complete && holdsFor(hypothesis, exitAbove, length, range);
  return {
    holds,
    worst: Object.freeze({ exitAbove, ...momenta(chapter), ...protonGap(chapter, length ?? 0) }),
  };
}

export function points(chapter, seed) {
  return Object.freeze(
    droplets(chapter, seed).map((p) => Object.freeze({ x: p.x, y: p.y, sigma: 0 })),
  );
}

export function curve(chapter, formula, xs, hypothesis) {
  if (STEP_LAWS.includes(formula)) return stepCurve(chapter, formula);
  return hypothesisPath(chapter, hypothesis);
}

export function thumbMarks(chapter, id) {
  const path = hypothesisPath(chapter, id);
  if (path.length === 0) return null;
  const r = chamberRadiusCm(chapter);
  return Object.freeze({
    plate: Object.freeze([Object.freeze({ x: -r, y: 0 }), Object.freeze({ x: r, y: 0 })]),
    arrow: Object.freeze({ from: path[ARROW_FROM], to: path[ARROW_TO] }),
    heavy: id === 'proton',
    alt: `ch09.thumbAlt.${id}`,
  });
}

export function total() {
  return MEASUREMENTS.length;
}

export const kind = Object.freeze({
  total,
  points,
  curve,
  thumbCurve: (chapter, id) => hypothesisPath(chapter, id),
  thumbMarks,
  thumbHeight: THUMB_HEIGHT,
  judge,
  domain: () => [-VIEW_HALF_CM * THUMB_ASPECT, VIEW_HALF_CM * THUMB_ASPECT],
  range: () => [-VIEW_HALF_CM, VIEW_HALF_CM],
  thumbKeys: Object.freeze({ x: 'ch09.thumbX', y: 'ch09.thumbY' }),
});
