import {
  alphaEstimate,
  createGateCounts,
  heraldedPhotonNumber,
  measureGates,
  thermalPhotonNumber,
} from '../engine/anticorrelation.js';
import { createStream } from '../engine/rng.js';

const N_MAX = 40;
const WINDOWS_PER_UNIT = 1000;

export function isGates(experiment) {
  return experiment.gates !== undefined;
}

function photonNumber(g) {
  if (g.light === 'thermal') return thermalPhotonNumber(g.mean, N_MAX);
  if (g.light === 'heralded') return heraldedPhotonNumber(g.herald, g.mean, N_MAX);
  throw new RangeError(`unknown light: ${g.light}`);
}

export function alphaError(counts) {
  const alpha = alphaEstimate(counts);
  if (alpha === null) return null;
  if (counts.coincidences > 0) return alpha / Math.sqrt(counts.coincidences);
  return counts.gates / (counts.transmitted * counts.reflected);
}

export function gatePoints(chapter, seed) {
  const g = chapter.experiment.gates;
  const stream = createStream(seed, 'physics');
  const counts = createGateCounts();
  const q = photonNumber(g);
  const points = [];
  for (let c = 1; c <= g.checkpoints; c += 1) {
    const upTo = Math.round((g.count * c) / g.checkpoints);
    measureGates(counts, q, g.efficiency, upTo - counts.gates, stream);
    const alpha = alphaEstimate(counts);
    if (alpha !== null) {
      points.push(
        Object.freeze({ x: counts.gates / WINDOWS_PER_UNIT, y: alpha, sigma: alphaError(counts) }),
      );
    }
  }
  return Object.freeze(points);
}

export function gateCurve(chapter, formula, xs) {
  if (formula !== 'chance' && formula !== 'wave') return [];
  return xs.map((x) => ({ x, y: 1 }));
}

export function gateJudge(chapter, points, formula) {
  const g = chapter.experiment.gates;
  if (points.length === 0) return { holds: false, worst: { alpha: null, error: null } };
  const { y: alpha, sigma: error } = points[points.length - 1];
  const holds =
    (formula === 'chance' && Math.abs(alpha - 1) <= g.sigmas * error) ||
    (formula === 'wave' && alpha + g.sigmas * error >= 1);
  return { holds, worst: { alpha, error } };
}

export function gateDomain(chapter) {
  return [0, chapter.experiment.gates.count / WINDOWS_PER_UNIT];
}
