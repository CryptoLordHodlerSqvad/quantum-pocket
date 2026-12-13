import { evenGrid } from './spectrum.js';
import { idealVisibility, photonTotal, runPhotons, stepCounts } from './ch11-photons.js';

export const CURVE_SAMPLES = 97;

export function xMax(chapter) {
  const { steps, stepsPerWavelength } = chapter.experiment.run;
  return steps / stepsPerWavelength;
}

export function clicksTop(chapter) {
  return chapter.experiment.run.photonsPerStep;
}

export function formulaVisibility(chapter, formula) {
  if (formula === 'einstein') return 1;
  if (formula === 'visibility') return idealVisibility(chapter);
  return null;
}

export function expected(chapter, v, detector, xs = evenGrid(0, xMax(chapter), CURVE_SAMPLES)) {
  const sign = detector === 1 ? 1 : -1;
  return xs.map((x) => ({
    x,
    y: (clicksTop(chapter) / 2) * (1 + sign * v * Math.cos(2 * Math.PI * x)),
  }));
}

export function curve(chapter, formula, xs = evenGrid(0, xMax(chapter), CURVE_SAMPLES)) {
  const v = formulaVisibility(chapter, formula);
  if (v === null) return [];
  return expected(chapter, v, 1, xs);
}

function sigmasFrom(V, error, target) {
  if (error > 0) return Math.abs(V - target) / error;
  return V === target ? 0 : Infinity;
}

export function judge(chapter, estimate, formula) {
  const { V, error } = estimate;
  const known = formulaVisibility(chapter, formula);
  const target = known ?? 1;
  const sigmas = sigmasFrom(V, error, target);
  const holds = known !== null && Math.abs(V - target) <= chapter.experiment.run.sigmas * error;
  return { holds, worst: { V, error, sigmas } };
}

export function points(chapter, seed) {
  return Object.freeze(
    stepCounts(chapter, runPhotons(chapter, seed)).map((s) =>
      Object.freeze({ x: s.x, y: s.d1, sigma: 0 }),
    ),
  );
}

export function answer(chapter, estimate) {
  return { value: estimate.V, error: estimate.error, params: {} };
}

export function total(chapter) {
  return photonTotal(chapter);
}

export const kind = Object.freeze({
  total,
  points,
  curve,
  judge,
  domain: (chapter) => [0, xMax(chapter)],
  range: (chapter) => [0, clicksTop(chapter)],
  thumbKeys: Object.freeze({ x: 'ch11.thumbX', y: 'ch11.thumbY' }),
});
