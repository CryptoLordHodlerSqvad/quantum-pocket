import { peakAngleDeg, runReadings, scanAngles, scanPeaks } from './ch07-scan.js';
import { evenGrid } from './spectrum.js';
import {
  isVoltageScan,
  voltageCurve,
  voltageDomain,
  voltageJudge,
  voltagePoints,
} from './ch07-voltage-scan.js';

export const RANGE_TOP = 5;
export const CURVE_SAMPLES = 81;

export function beamLines(chapter, formula, voltages = chapter.experiment.run.voltages) {
  if (formula === 'debroglie') {
    return Object.freeze(
      voltages
        .filter((voltage) => peakAngleDeg(chapter, voltage) !== null)
        .map((voltage) => Object.freeze({ voltage, x: peakAngleDeg(chapter, voltage) })),
    );
  }
  if (formula === 'transparent') {
    return Object.freeze([
      Object.freeze({ voltage: null, x: chapter.experiment.peakColatitudeDeg }),
    ]);
  }
  return Object.freeze([]);
}

export function curve(
  chapter,
  formula,
  xs = evenGrid(chapter.experiment.sweep.min, chapter.experiment.sweep.max, CURVE_SAMPLES),
) {
  if (formula === 'transparent') {
    return xs.map((x) => ({ x, y: chapter.experiment.peakColatitudeDeg }));
  }
  if (formula === 'debroglie') {
    return xs
      .filter((x) => peakAngleDeg(chapter, x) !== null)
      .map((x) => ({ x, y: peakAngleDeg(chapter, x) }));
  }
  return [];
}

function fitsTransparent(peaks) {
  return peaks.every((p) => p.x === peaks[0].x);
}

function fitsDeBroglie(chapter, peaks) {
  const { toleranceDeg } = chapter.experiment.run;
  return peaks.every((p) => {
    const line = peakAngleDeg(chapter, p.voltage);
    return line !== null && Math.abs(p.x - line) <= toleranceDeg;
  });
}

export function answer(chapter, measured) {
  const { voltage } = chapter.prediction.axis.params;
  const peak = scanPeaks(chapter, measured).find((p) => p.voltage === voltage);
  if (!peak) return null;
  return { value: peak.x, error: null, params: { voltage } };
}

export function judge(chapter, measured, formula) {
  const peaks = scanPeaks(chapter, measured);
  const xs = peaks.map((p) => p.x);
  const moved = Math.max(...xs) - Math.min(...xs);
  let holds = false;
  if (peaks.length === chapter.experiment.run.voltages.length) {
    if (formula === 'transparent') holds = fitsTransparent(peaks);
    if (formula === 'debroglie') holds = fitsDeBroglie(chapter, peaks);
  }
  return { holds, worst: { peaks, moved } };
}

export function points(chapter, seed) {
  return Object.freeze(
    scanPeaks(chapter, runReadings(chapter, seed)).map((p) =>
      Object.freeze({ x: p.voltage, y: p.x, sigma: 0 }),
    ),
  );
}

export function total(chapter) {
  return chapter.experiment.run.voltages.length * scanAngles(chapter).length;
}

export const kind = Object.freeze({
  total,
  points: (chapter, seed) =>
    isVoltageScan(chapter.experiment) ? voltagePoints(chapter, seed) : points(chapter, seed),
  curve: (chapter, formula, xs) =>
    isVoltageScan(chapter.experiment)
      ? voltageCurve(chapter, formula, xs)
      : curve(chapter, formula, xs),
  judge: (chapter, measured, formula) =>
    isVoltageScan(chapter.experiment)
      ? voltageJudge(chapter, measured, formula)
      : judge(chapter, measured, formula),
  domain: (chapter) =>
    isVoltageScan(chapter.experiment)
      ? voltageDomain(chapter)
      : [chapter.experiment.sweep.min, chapter.experiment.sweep.max],
  range: (chapter) =>
    isVoltageScan(chapter.experiment) ? [0, 1] : [...chapter.experiment.collectorDeg],
  thumbKeys: Object.freeze({ x: 'ch07.thumbX', y: 'ch07.thumbY' }),
});
