import { evenGrid } from './spectrum.js';
import {
  idealVisibility,
  photonTotal,
  runPhotons,
  stepCounts,
  visibilityEstimate,
} from './ch11-photons.js';
import { gateCurve, gateDomain, gateJudge, gatePoints, isGates } from './ch11-gates.js';
import { isPlate, plateCurve, plateDomain, plateJudge, platePoints } from './ch11-plate.js';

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

function isFringes(experiment) {
  return experiment.fringes !== undefined;
}

function fringeScope(chapter) {
  const f = chapter.experiment.fringes;
  const run = {
    steps: f.steps,
    stepsPerWavelength: f.stepsPerWavelength,
    photonsPerStep: f.photonsPerStep,
    sigmas: f.sigmas,
  };
  return { ...chapter, experiment: { phiDeg: f.phiDeg, run } };
}

function fringesJudge(chapter, pts, formula) {
  const scope = fringeScope(chapter);
  const { photonsPerStep } = scope.experiment.run;
  const steps = pts.map((pt, k) => ({ step: k, d1: pt.y, d2: photonsPerStep - pt.y }));
  const estimate = visibilityEstimate(scope, steps);
  if (estimate === null) return { holds: false, worst: { V: null, error: null, sigmas: null } };
  return judge(scope, estimate, formula);
}

const BENCH = Object.freeze({
  points,
  curve,
  judge,
  domain: (chapter) => [0, xMax(chapter)],
  range: (chapter) => [0, clicksTop(chapter)],
});

const PLATE = Object.freeze({
  points: platePoints,
  curve: plateCurve,
  judge: plateJudge,
  domain: plateDomain,
  range: () => [0, 1],
});

const GATES = Object.freeze({
  points: gatePoints,
  curve: gateCurve,
  judge: gateJudge,
  domain: gateDomain,
  range: () => [0, 1],
});

const FRINGES = Object.freeze({
  points: (chapter, seed) => points(fringeScope(chapter), seed),
  curve: (chapter, formula, xs) => curve(fringeScope(chapter), formula, xs),
  judge: fringesJudge,
  domain: (chapter) => [0, xMax(fringeScope(chapter))],
  range: () => [0, 1],
});

const STEP_KINDS = Object.freeze([
  { applies: isPlate, kind: PLATE },
  { applies: isGates, kind: GATES },
  { applies: isFringes, kind: FRINGES },
]);

function shapeKind(chapter) {
  const hit = STEP_KINDS.find((s) => s.applies(chapter.experiment));
  return hit ? hit.kind : BENCH;
}

export const kind = Object.freeze({
  total,
  points: (chapter, seed) => shapeKind(chapter).points(chapter, seed),
  curve: (chapter, formula, xs) => shapeKind(chapter).curve(chapter, formula, xs),
  judge: (chapter, measured, formula) => shapeKind(chapter).judge(chapter, measured, formula),
  domain: (chapter) => shapeKind(chapter).domain(chapter),
  range: (chapter) => shapeKind(chapter).range(chapter),
  thumbKeys: Object.freeze({ x: 'ch11.thumbX', y: 'ch11.thumbY' }),
});
