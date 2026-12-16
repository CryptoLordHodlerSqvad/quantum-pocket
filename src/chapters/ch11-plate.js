import { plateGrains, plateVisibility } from '../engine/feeble-light.js';
import { createStream } from '../engine/rng.js';

export function isPlate(experiment) {
  return experiment.plate !== undefined;
}

export function platePoints(chapter, seed) {
  const p = chapter.experiment.plate;
  const counts = plateGrains(
    p.visibility,
    p.positions,
    p.positionsPerFringe,
    p.grains,
    createStream(seed, 'physics'),
  );
  return Object.freeze(
    counts.map((y, k) => Object.freeze({ x: k / p.positionsPerFringe, y, sigma: 0 })),
  );
}

export function plateCurve(chapter, formula, xs) {
  if (formula !== 'sharp') return [];
  const p = chapter.experiment.plate;
  const perPosition = p.grains / p.positions;
  return xs.map((x) => ({
    x,
    y: perPosition * (1 + p.visibility * Math.cos(2 * Math.PI * x)),
  }));
}

export function plateJudge(chapter, points, formula) {
  const p = chapter.experiment.plate;
  const { V, error } = plateVisibility(
    points.map((pt) => pt.y),
    p.positionsPerFringe,
  );
  const holds =
    formula === 'sharp' && V !== null && Math.abs(V - p.visibility) <= p.sigmas * error;
  return { holds, worst: { V, error } };
}

export function plateDomain(chapter) {
  const p = chapter.experiment.plate;
  return [0, p.positions / p.positionsPerFringe];
}
