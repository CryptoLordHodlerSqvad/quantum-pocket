import { maxKineticEnergy } from '../engine/photoelectric.js';

export const TERA = 1e12;
export const AGREEMENT_SIGMAS = 2;

function emittedOf(points) {
  return points.filter((p) => p.emitted);
}

/**
 * Ordinary least squares of sqrt(y) against x over the emitted points.
 * @param {{ x: number, y: number, emitted: boolean }[]} points
 * @returns {{ a: number, b: number }}
 */
export function sqrtFit(points) {
  const emitted = emittedOf(points);
  if (emitted.length < 2) throw new RangeError(`need two emitted points, got ${emitted.length}`);
  const meanX = emitted.reduce((sum, p) => sum + p.x, 0) / emitted.length;
  const roots = emitted.map((p) => Math.sqrt(p.y));
  const meanRoot = roots.reduce((sum, r) => sum + r, 0) / emitted.length;
  let covariance = 0;
  let variance = 0;
  emitted.forEach((p, i) => {
    covariance += (p.x - meanX) * (roots[i] - meanRoot);
    variance += (p.x - meanX) ** 2;
  });
  const a = covariance / variance;
  return { a, b: meanRoot - a * meanX };
}

function classicalLaw(points) {
  const base = emittedOf(points).reduce((a, b) => (b.x < a.x ? b : a));
  return (x) => (base.y * x) / base.x;
}

function ladenburgLaw(points) {
  const { a, b } = sqrtFit(points);
  return (x) => Math.max(0, a * x + b) ** 2;
}

/**
 * The law of a formula as a function of x, or null when the formula is not a photoelectric law.
 * @param {string} formula
 * @param {{ x: number, y: number, emitted: boolean }[]} points measured or computed points
 * @param {number} workFunction work function in electronvolts
 * @returns {((x: number) => number) | null}
 */
export function lawAt(formula, points, workFunction) {
  if (formula === 'einstein') return (x) => maxKineticEnergy(x * TERA, workFunction) ?? 0;
  if (formula === 'classical') return classicalLaw(points);
  if (formula === 'ladenburg') return ladenburgLaw(points);
  return null;
}
