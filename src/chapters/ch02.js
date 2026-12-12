import {
  emissionTimes,
  maxKineticEnergy,
  thresholdFrequency,
} from '../engine/photoelectric.js';
import { SPEED_OF_LIGHT } from '../engine/constants.js';
import { uniform } from '../engine/rng.js';

export const TERA = 1e12;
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
  return workFunctionOf(chapter, chapter.experiment.metal);
}

function lightPoint(experiment, workFunction, light, seed, index) {
  const x = frequencyTHz(light.wavelength);
  const energy = energyAt(x, workFunction);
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
  const workFunction = sampleWorkFunction(chapter);
  return Object.freeze(
    experiment.lights.map((light, index) => lightPoint(experiment, workFunction, light, seed, index)),
  );
}

export function curve(chapter, formula) {
  if (formula !== 'einstein') return [];
  const workFunction = sampleWorkFunction(chapter);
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
  const workFunction = sampleWorkFunction(chapter);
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

const VISIBLE_STOPS = Object.freeze([
  [400, [0x82, 0x00, 0xff]],
  [440, [0x00, 0x00, 0xff]],
  [490, [0x00, 0xff, 0xff]],
  [510, [0x00, 0xff, 0x00]],
  [580, [0xff, 0xff, 0x00]],
  [645, [0xff, 0x00, 0x00]],
  [700, [0xff, 0x00, 0x00]],
  [750, [0x80, 0x00, 0x00]],
]);

function hexChannel(value) {
  return Math.round(value).toString(16).padStart(2, '0');
}

export function interpolateStops(nm) {
  let index = 0;
  while (index < VISIBLE_STOPS.length - 2 && nm > VISIBLE_STOPS[index + 1][0]) index += 1;
  const [from, low] = VISIBLE_STOPS[index];
  const [to, high] = VISIBLE_STOPS[index + 1];
  const t = (nm - from) / (to - from);
  return `#${low.map((c, i) => hexChannel(c + (high[i] - c) * t)).join('')}`;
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
  const nm = wavelengthNm(thz);
  if (nm < visible[0] || nm > visible[1]) return null;
  return interpolateStops(nm);
}

export function isUltraviolet(thz) {
  return wavelengthNm(thz) < 400;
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
