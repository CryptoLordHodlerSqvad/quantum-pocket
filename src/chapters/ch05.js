import { applyGate, createState } from '../engine/statevector.js';
import { AXIS, basisRotation, measureAt } from '../engine/qubit.js';
import { uniform } from '../engine/rng.js';
import { traceSeparation } from '../engine/stern-gerlach.js';

export const PLATE_HALF_WIDTH_MM = 0.6;
export const TRACE_TOLERANCE_MM = 1e-9;
export const LIP_SAMPLES = 48;
export const BAND_LINES = 48;
export const SLOW_ATOMS = 10;
export const SLOW_MS = 300;
export const FAST_MS = 25;
export const DEVELOP_MS = 1200;

const MM_PER_M = 1000;
const CM_PER_M = 100;

export function separationMm(chapter) {
  const e = chapter.experiment;
  return (
    traceSeparation({
      moment: e.bohrMagnetonJoulePerTesla,
      gradient: e.gradientTeslaPerCm * CM_PER_M,
      length: e.magnetLengthCm / CM_PER_M,
      mass: e.silverMassKg,
      speed: e.speedMetresPerSecond,
    }) * MM_PER_M
  );
}

export function answer(chapter, measured) {
  if (measured.length === 0) return null;
  return { value: separationMm(chapter), error: null, params: {} };
}

export function halfLength(chapter) {
  return chapter.experiment.traceLengthMm / 2;
}

export function lipHalfWidth(chapter, x) {
  return (separationMm(chapter) / 2) * Math.max(0, 1 - (x / halfLength(chapter)) ** 2);
}

export function spinUp(cosTheta, u) {
  const state = createState(1);
  applyGate(state, basisRotation(Math.acos(cosTheta) / 2), 0);
  return measureAt(state, 0, AXIS.z, u) === 1;
}

export function points(chapter, seed) {
  const L = halfLength(chapter);
  return Object.freeze(
    Array.from({ length: chapter.experiment.atoms }, (_, i) => {
      const x = (2 * uniform(seed, 'physics', i, 0) - 1) * L;
      const up = spinUp(2 * uniform(seed, 'physics', i, 1) - 1, uniform(seed, 'physics', i, 2));
      const y = (up ? 1 : -1) * lipHalfWidth(chapter, x);
      return Object.freeze({ x, y, sigma: 0, up });
    }),
  );
}

function xs(chapter, n) {
  const L = halfLength(chapter);
  return Array.from({ length: n + 1 }, (_, k) => -L + (2 * L * k) / n);
}

function lips(chapter) {
  const grid = xs(chapter, LIP_SAMPLES);
  const upper = grid.map((x) => ({ x, y: lipHalfWidth(chapter, x) }));
  const lower = [...grid].reverse().map((x) => ({ x, y: -lipHalfWidth(chapter, x) }));
  return [...upper, ...lower];
}

function hatching(chapter) {
  return xs(chapter, BAND_LINES).flatMap((x, k) => {
    const h = lipHalfWidth(chapter, x);
    const pair = [
      { x, y: -h },
      { x, y: h },
    ];
    return k % 2 === 0 ? pair : pair.reverse();
  });
}

export function curve(chapter, formula) {
  if (formula === 'bohr') return lips(chapter);
  if (formula === 'classical') return hatching(chapter);
  if (formula === 'triplet') return [...lips(chapter), { x: halfLength(chapter), y: 0 }];
  return [];
}

function between(chapter, measured) {
  return measured.filter(
    (atom) => Math.abs(atom.y) < lipHalfWidth(chapter, atom.x) - TRACE_TOLERANCE_MM,
  ).length;
}

function centre(measured) {
  return measured.filter((atom) => Math.abs(atom.y) < TRACE_TOLERANCE_MM).length;
}

function holdsFor(formula, inBetween, middle) {
  switch (formula) {
    case 'bohr':
      return inBetween === 0;
    case 'classical':
      return inBetween > 0;
    case 'triplet':
      return middle > 0 && middle === inBetween;
    default:
      throw new RangeError(`unknown chapter 5 law: ${formula}`);
  }
}

export function judge(chapter, measured, formula) {
  const inBetween = between(chapter, measured);
  const upper = measured.filter((atom) => atom.up === true).length;
  const holds = holdsFor(formula, inBetween, centre(measured));
  return {
    holds,
    worst: { count: measured.length, upper, lower: measured.length - upper, between: inBetween },
  };
}

export function atomTimes(count) {
  return Array.from({ length: count }, (_, i) =>
    i < SLOW_ATOMS
      ? (i + 1) * SLOW_MS
      : SLOW_ATOMS * SLOW_MS + (i + 1 - SLOW_ATOMS) * FAST_MS,
  );
}

export function total(chapter) {
  return chapter.experiment.atoms;
}

export const kind = Object.freeze({
  total,
  points,
  curve,
  judge,
  domain: () => [-PLATE_HALF_WIDTH_MM, PLATE_HALF_WIDTH_MM],
  range: (chapter) => [-chapter.prediction.axis.max / 2, chapter.prediction.axis.max / 2],
  thumbKeys: Object.freeze({ x: 'ch05.thumbX', y: 'ch05.thumbY' }),
});
