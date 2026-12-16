import { comptonShift, scatteredWavelength, unshiftedFraction } from '../engine/compton.js';
import { createStream } from '../engine/rng.js';
import { gaussian } from './ch01.js';
import { evenGrid } from './spectrum.js';

export const PM = 1e-12;
export const DEG = Math.PI / 180;
export const PEAK_TOLERANCE_PM = 0.5;
export const RANGE_TOP = 1.2;
export const CURVE_SAMPLES = 161;

export function targetCharge(chapter, targetId) {
  const target = chapter.explore.targets.find((t) => t.id === targetId);
  if (!target) throw new RangeError(`unknown target: ${targetId}`);
  return target.Z;
}

export function scanGrid(chapter) {
  const { min, max, step } = chapter.experiment.scan;
  const n = Math.round((max - min) / step) + 1;
  return Object.freeze(
    Array.from({ length: n }, (_, i) => Number((min + i * step).toFixed(6))),
  );
}

export function shiftAt(angleDeg) {
  return comptonShift(angleDeg * DEG) / PM;
}

export function shiftedLine(chapter, angleDeg) {
  return scatteredWavelength(chapter.experiment.lambda0Pm * PM, angleDeg * DEG) / PM;
}

export function lineWeights(chapter, targetId, angleDeg) {
  const u = unshiftedFraction(
    chapter.experiment.lambda0Pm * PM,
    angleDeg * DEG,
    targetCharge(chapter, targetId),
  );
  return Object.freeze({ unshifted: u, shifted: 1 - u });
}

export function lineShape(chapter, x, centre) {
  return Math.exp(-((x - centre) ** 2) / (2 * chapter.experiment.lineWidthPm ** 2));
}

export function spectrum(chapter, targetId, angleDeg) {
  const { background, lambda0Pm } = chapter.experiment;
  const { unshifted, shifted } = lineWeights(chapter, targetId, angleDeg);
  const line = shiftedLine(chapter, angleDeg);
  return (x) =>
    background +
    unshifted * lineShape(chapter, x, lambda0Pm) +
    shifted * lineShape(chapter, x, line);
}

export function angleOf(chapter) {
  return chapter.experiment.angle ?? chapter.prediction.axis.angle;
}

export function points(chapter, seed, angleDeg = angleOf(chapter)) {
  const { target, noise } = chapter.experiment;
  const stream = createStream(seed, 'physics');
  const spectrumAt = spectrum(chapter, target, angleDeg);
  return Object.freeze(
    scanGrid(chapter).map((x, i) =>
      Object.freeze({ x, y: spectrumAt(x) + noise * gaussian(stream.event(i)), sigma: 0 }),
    ),
  );
}

export function lineOf(chapter, formula, angleDeg = angleOf(chapter)) {
  if (formula === 'thomson') return chapter.experiment.lambda0Pm;
  if (formula === 'compton') return shiftedLine(chapter, angleDeg);
  if (formula === 'tertiary') {
    const { tertiaryAngle } = chapter.experiment;
    return typeof tertiaryAngle === 'number' ? shiftedLine(chapter, tertiaryAngle) : null;
  }
  return null;
}

export function answer(chapter, measured) {
  if (measured.length === 0) return null;
  return {
    value: peakOf(measured).x,
    error: null,
    params: { angle: chapter.prediction.axis.angle },
  };
}

export function curve(
  chapter,
  formula,
  xs = evenGrid(chapter.experiment.scan.min, chapter.experiment.scan.max, CURVE_SAMPLES),
  angleDeg = angleOf(chapter),
) {
  const centre = lineOf(chapter, formula, angleDeg);
  if (centre === null) return [];
  const { background } = chapter.experiment;
  return xs.map((x) => ({ x, y: background + lineShape(chapter, x, centre) }));
}

export function peakOf(readings) {
  return readings.reduce((a, b) => (b.y > a.y ? b : a));
}

export function judge(chapter, measured, formula) {
  const peak = peakOf(measured);
  const centre = lineOf(chapter, formula);
  const { lambda0Pm } = chapter.experiment;
  return {
    holds: centre !== null && Math.abs(peak.x - centre) <= PEAK_TOLERANCE_PM,
    worst: { peak: peak.x, shift: peak.x - lambda0Pm, lambda0: lambda0Pm },
  };
}

export function total(chapter) {
  return scanGrid(chapter).length;
}

export const kind = Object.freeze({
  total,
  points: (chapter, seed) => points(chapter, seed),
  curve,
  judge,
  domain: (chapter) => [chapter.experiment.scan.min, chapter.experiment.scan.max],
  range: () => [0, RANGE_TOP],
  thumbKeys: Object.freeze({ x: 'ch06.thumbX', y: 'ch06.thumbY' }),
});
