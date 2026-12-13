import { detectorProbability, distinguishability, likelihood, visibility } from '../engine/interferometer.js';
import { CURVE_SAMPLES, xMax } from './ch11.js';
import { DEG } from './ch11-photons.js';
import { evenGrid } from './spectrum.js';

export const PROBABILITY_SAMPLES = CURVE_SAMPLES;

const TARGET_TYPES = ['visibilityTarget', 'guessTarget'];

export function startAngle(chapter) {
  return chapter.explore.marker.start;
}

export function snapAngle(chapter, value) {
  const { min, max, step } = chapter.explore.marker;
  return Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step));
}

export function markerValues(angleDeg) {
  const marker = angleDeg * DEG;
  return Object.freeze({ V: visibility(marker), D: distinguishability(marker), L: likelihood(marker) });
}

export function probabilityCurves(chapter, angleDeg) {
  const xs = evenGrid(0, xMax(chapter), PROBABILITY_SAMPLES);
  const marker = angleDeg * DEG;
  const p = (x) => detectorProbability(2 * Math.PI * x, marker);
  return Object.freeze({
    d1: xs.map((x) => ({ x, y: p(x) })),
    d2: xs.map((x) => ({ x, y: 1 - p(x) })),
  });
}

function isDone(challenge, angleDeg) {
  if (!TARGET_TYPES.includes(challenge.type)) {
    throw new RangeError(`unknown challenge type ${challenge.type}`);
  }
  return Math.abs(angleDeg - challenge.phiDeg) <= challenge.toleranceDeg;
}

export function challengesDone(chapter, angleDeg) {
  return chapter.explore.challenges
    .filter((challenge) => isDone(challenge, angleDeg))
    .map((challenge) => challenge.id);
}
