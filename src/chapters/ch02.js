import {
  emissionTimes,
  maxKineticEnergy,
  thresholdFrequency,
} from '../engine/photoelectric.js';
import { SPEED_OF_LIGHT } from '../engine/constants.js';
import { uniform } from '../engine/rng.js';

export const TERA = 1e12;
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

function lightPoint(experiment, light, seed, index) {
  const x = frequencyTHz(light.wavelength);
  const energy = energyAt(x, experiment.workFunction);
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
    sigma: 0,
  });
}

export function points(chapter, seed) {
  const { experiment } = chapter;
  return Object.freeze(
    experiment.lights.map((light, index) => lightPoint(experiment, light, seed, index)),
  );
}

export function curve(chapter, formula) {
  if (formula !== 'einstein') return [];
  const { workFunction } = chapter.experiment;
  return [
    { x: thresholdTHz(workFunction), y: 0 },
    { x: CHART_X_MAX, y: energyAt(CHART_X_MAX, workFunction) },
  ];
}

function predictsEmission(formula, x, workFunction) {
  return formula === 'einstein' ? energyAt(x, workFunction) !== null : true;
}

function predictedEnergy(formula, x, workFunction) {
  return formula === 'einstein' ? (energyAt(x, workFunction) ?? 0) : null;
}

function judgeChapter(chapter, measured, formula) {
  const { workFunction } = chapter.experiment;
  const mismatch = measured.find(
    (point) => point.emitted !== predictsEmission(formula, point.x, workFunction),
  );
  const worst = mismatch ?? measured[measured.length - 1];
  return {
    holds: mismatch === undefined,
    worst: {
      id: worst.id,
      x: worst.x,
      count: worst.times.length,
      seconds: worst.seconds,
      measured: worst.y,
      predicted: predictedEnergy(formula, worst.x, workFunction),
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

export const kind = Object.freeze({
  total,
  points,
  curve,
  judge: judgeChapter,
  domain: () => [CHART_X_MIN, CHART_X_MAX],
  range: (chapter) => [0, chapter.prediction.axis.max],
  thumbKeys: Object.freeze({ x: 'ch02.thumbX', y: 'ch02.thumbY' }),
});
