import { comptonWavelength } from '../engine/compton.js';
import { evenGrid } from './spectrum.js';
import {
  CURVE_SAMPLES,
  PM,
  lineWeights,
  shiftAt,
  shiftedLine,
  spectrum,
} from './ch06.js';

export const RELATIVE_MATCH = 1e-9;

function near(a, b) {
  return Math.abs(a - b) <= RELATIVE_MATCH * Math.abs(b);
}

export function exploreCurve(
  chapter,
  targetId,
  angleDeg,
  xs = evenGrid(chapter.experiment.scan.min, chapter.experiment.scan.max, CURVE_SAMPLES),
) {
  const f = spectrum(chapter, targetId, angleDeg);
  return xs.map((x) => ({ x, y: f(x) }));
}

export function readout(chapter, targetId, angleDeg) {
  return Object.freeze({
    shift: shiftAt(angleDeg),
    line: shiftedLine(chapter, angleDeg),
    unshifted: lineWeights(chapter, targetId, angleDeg).unshifted,
  });
}

const RULES = Object.freeze({
  shiftEqualsComptonWavelength: ({ angle }) => near(shiftAt(angle), comptonWavelength() / PM),
  shiftRatio: ({ angle }, c) => near(shiftAt(angle), c.ratio * shiftAt(c.reference)),
  unshiftedDominates: ({ chapter, target, angle }, c) =>
    angle === c.angle && lineWeights(chapter, target, angle).unshifted > 0.5,
});

function ruleOf(type) {
  if (!Object.hasOwn(RULES, type)) throw new RangeError(`unknown challenge type: ${type}`);
  return RULES[type];
}

export function challengesDone(state) {
  return state.chapter.explore.challenges
    .filter((challenge) => ruleOf(challenge.type)(state, challenge))
    .map((challenge) => challenge.id);
}
