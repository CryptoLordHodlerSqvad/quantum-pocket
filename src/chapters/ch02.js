import {
  emissionTimes,
  maxKineticEnergy,
  thresholdFrequency,
} from '../engine/photoelectric.js';
import { SPEED_OF_LIGHT } from '../engine/constants.js';
import { uniform } from '../engine/rng.js';
import { visibleColour } from './visible-colour.js';
import { AGREEMENT_SIGMAS, TERA, lawAt } from './ch02-laws.js';

export { interpolateStops } from './visible-colour.js';
export { TERA } from './ch02-laws.js';

const NANO = 1e-9;
export const CHART_X_MIN = 400;
export const CHART_X_MAX = 800;

export function frequencyTHz(wavelength) {
  return SPEED_OF_LIGHT / wavelength / TERA;
}

export function thresholdTHz(workFunction) {
  return thresholdFrequency(workFunction) / TERA;
}

export function energyAt(thz, workFunction) {
  return maxKineticEnergy(thz * TERA, workFunction);
}

export function lightStream(seed, index) {
  return { at: (i) => uniform(seed, 'physics', i, index) };
}

export function workFunctionOf(chapter, metal) {
  return chapter.explore.metals.find((m) => m.id === metal).workFunction;
}

export function sampleWorkFunction(chapter) {
  return chapter.experiment.workFunction ?? workFunctionOf(chapter, chapter.experiment.metal);
}

function domainOf(chapter) {
  return chapter?.experiment?.domain ?? [CHART_X_MIN, CHART_X_MAX];
}

function lightPoint(experiment, workFunction, light, seed, index) {
  const frequency = frequencyTHz(light.wavelength);
  const x = experiment.x === 'intensity' ? light.intensity : frequency;
  const energy = energyAt(frequency, workFunction);
  const emitted = energy !== null;
  const times = emissionTimes(
    lightStream(seed, index),
    emitted ? experiment.rate : 0,
    light.seconds,
  );
  return Object.freeze({
    id: light.id,
    intensity: light.intensity,
    seconds: light.seconds,
    x,
    y: energy ?? 0,
    energy,
    emitted,
    times,
    sigma: AGREEMENT_SIGMAS * (experiment.sigma ?? 0),
  });
}

export function points(chapter, seed) {
  const { experiment } = chapter;
  const workFunction = sampleWorkFunction(chapter);
  return Object.freeze(
    experiment.lights.map((light, index) => lightPoint(experiment, workFunction, light, seed, index)),
  );
}

export function answer(chapter, measured) {
  const { wavelength } = chapter.prediction.axis;
  const light = chapter.experiment.lights.reduce((a, b) =>
    Math.abs(b.wavelength - wavelength) < Math.abs(a.wavelength - wavelength) ? b : a,
  );
  const point = measured.find((p) => p.id === light.id);
  if (!point || point.energy === null) return null;
  return { value: point.energy, error: null, params: {} };
}

function einsteinCurve(chapter, workFunction) {
  const [min, max] = domainOf(chapter);
  const start = Math.max(thresholdTHz(workFunction), min);
  return [
    { x: start, y: energyAt(start, workFunction) ?? 0 },
    { x: max, y: energyAt(max, workFunction) },
  ];
}

export function curve(chapter, formula, xs) {
  if (formula === 'einstein') return einsteinCurve(chapter, sampleWorkFunction(chapter));
  if (formula !== 'classical' && formula !== 'ladenburg') return [];
  const law = lawAt(formula, points(chapter, 0), sampleWorkFunction(chapter));
  return xs.map((x) => ({ x, y: law(x) }));
}

function predictsEmission(formula, x, workFunction) {
  return formula === 'einstein' ? energyAt(x, workFunction) !== null : true;
}

function sigmaMismatch(chapter, measured, formula) {
  if (!(chapter.experiment.sigma > 0)) return undefined;
  const law = lawAt(formula, measured, sampleWorkFunction(chapter));
  if (!law) return undefined;
  const misses = measured
    .filter((point) => point.emitted)
    .map((point) => ({ point, miss: Math.abs(point.y - law(point.x)) }))
    .filter(({ point, miss }) => miss > point.sigma);
  return misses.sort((a, b) => b.miss - a.miss)[0]?.point;
}

function judgeChapter(chapter, measured, formula) {
  const workFunction = sampleWorkFunction(chapter);
  const mismatch =
    measured.find((point) => point.emitted !== predictsEmission(formula, point.x, workFunction)) ??
    sigmaMismatch(chapter, measured, formula);
  const worst = mismatch ?? measured[measured.length - 1];
  const law = lawAt(formula, measured, workFunction);
  return {
    holds: mismatch === undefined,
    worst: {
      id: worst.id,
      x: worst.x,
      count: worst.times.length,
      seconds: worst.seconds,
      measured: worst.y,
      predicted: law?.(worst.x) ?? null,
    },
  };
}

export function total(chapter) {
  return chapter.experiment.lights.length;
}

export function schedule(points, gapMs = 700) {
  const events = [];
  let start = 0;
  points.forEach((point, index) => {
    events.push({ at: start, type: 'light', index });
    for (const time of point.times) {
      events.push({ at: start + time * 1000, type: 'electron', index });
    }
    events.push({ at: start + point.seconds * 1000, type: 'end', index });
    start += point.seconds * 1000;
  });
  events.push({ at: start + gapMs, type: 'verdict' });
  return Object.freeze(events.sort((a, b) => a.at - b.at));
}

export function wavelengthNm(thz) {
  return SPEED_OF_LIGHT / (thz * TERA) / NANO;
}

export function challengesDone({ chapter, thz, metal, seen }) {
  const { explore, experiment } = chapter;
  const threshold = thresholdTHz(sampleWorkFunction(chapter));
  const satisfied = {
    threshold: metal === experiment.metal && Math.abs(thz - threshold) <= explore.frequency.step,
    sameSlope: seen.size === 2,
  };
  return explore.challenges.filter((c) => satisfied[c.type]).map((c) => c.id);
}

export function beamColour(thz, visible = [400, 750]) {
  return visibleColour(wavelengthNm(thz), visible);
}

export function isUltraviolet(thz) {
  return wavelengthNm(thz) < 400;
}

export const kind = Object.freeze({
  total,
  points,
  curve,
  judge: judgeChapter,
  domain: domainOf,
  range: (chapter) => [0, chapter.prediction.axis.max],
  thumbKeys: Object.freeze({ x: 'ch02.thumbX', y: 'ch02.thumbY' }),
});
