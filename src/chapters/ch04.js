import { HYDROGEN, linesInRange, reducedMassRatio, vacuumWavelengthNm } from '../engine/hydrogen.js';
import { uniform } from '../engine/rng.js';

export const PLATE_TOP = 1.2;
export const LINE_TOLERANCE_NM = 1e-9;
export const SLOW_PHOTONS = 10;
export const SLOW_MS = 300;
export const FAST_MS = 100;
export const VERDICT_MS = 700;

export function atomOf(experiment) {
  return {
    Z: experiment.Z ?? 1,
    mu:
      experiment.nucleusMass === undefined ? HYDROGEN.mu : reducedMassRatio(experiment.nucleusMass),
  };
}

function linesOn(chapter, atom) {
  const { series, plate } = chapter.experiment;
  return Object.freeze(linesInRange(series, plate.min, plate.max, atom));
}

export function plateLines(chapter) {
  return linesOn(chapter, atomOf(chapter.experiment));
}

export function lawLines(chapter, formula) {
  if (formula === 'bohr') return plateLines(chapter);
  if (formula === 'balmer') return linesOn(chapter, HYDROGEN);
  if (formula === 'rigid') return linesOn(chapter, { Z: atomOf(chapter.experiment).Z, mu: 1 });
  return null;
}

export function axisLines(chapter) {
  return chapter.prediction.axis.known.map((n) =>
    vacuumWavelengthNm(n, chapter.experiment.series, HYDROGEN),
  );
}

export function points(chapter, seed) {
  const lines = plateLines(chapter);
  return Object.freeze(
    Array.from({ length: chapter.experiment.photons }, (_, i) => {
      const line = lines[Math.floor(uniform(seed, 'physics', i, 0) * lines.length)];
      return Object.freeze({ n: line.n, x: line.nm, y: uniform(seed, 'physics', i, 1), sigma: 0 });
    }),
  );
}

function spikes(lines) {
  return [...lines]
    .sort((a, b) => a.nm - b.nm)
    .flatMap(({ nm }) => [
      { x: nm, y: 0 },
      { x: nm, y: 1 },
      { x: nm, y: 0 },
    ]);
}

export function answer(chapter, measured) {
  const point = measured.find((p) => p.n === chapter.prediction.axis.next);
  if (!point) return null;
  return { value: point.x, error: null, params: {} };
}

export function curve(chapter, formula) {
  const { min, max } = chapter.experiment.plate;
  const lines = lawLines(chapter, formula);
  if (lines !== null) return [{ x: min, y: 0 }, ...spikes(lines), { x: max, y: 0 }];
  if (formula === 'larmor') return [{ x: min, y: 1 }, { x: max, y: 1 }];
  return [];
}

function onLine(x, lines) {
  return lines.some((line) => Math.abs(line.nm - x) <= LINE_TOLERANCE_NM);
}

export function judge(chapter, measured, formula) {
  const law = lawLines(chapter, formula);
  const lines = law ?? plateLines(chapter);
  const between = measured.filter((point) => !onLine(point.x, lines)).length;
  const holds = law === null ? between > 0 : between === 0;
  return {
    holds,
    worst: {
      count: measured.length,
      lines: new Set(measured.map((point) => point.n)).size,
      between,
    },
  };
}

export function photonTimes(count) {
  return Array.from({ length: count }, (_, i) =>
    i < SLOW_PHOTONS
      ? (i + 1) * SLOW_MS
      : SLOW_PHOTONS * SLOW_MS + (i + 1 - SLOW_PHOTONS) * FAST_MS,
  );
}

export function total(chapter) {
  return chapter.experiment.photons;
}

export const kind = Object.freeze({
  total,
  points,
  curve,
  judge,
  domain: (chapter) => [chapter.experiment.plate.min, chapter.experiment.plate.max],
  range: () => [0, PLATE_TOP],
  thumbKeys: Object.freeze({ x: 'ch04.thumbX', y: 'ch04.thumbY' }),
});
