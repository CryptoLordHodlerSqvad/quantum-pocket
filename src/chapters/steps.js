import { kindOf } from './kinds.js';

const CURVE_SAMPLES = 41;
const Y_AXIS_STEP = 0.5;
const Y_AXIS_HEADROOM = 1.15;

export function stepExperiment(chapter, step, value = null) {
  switch (step.act) {
    case 'bench':
      return chapter.experiment;
    case 'bet':
      return step.experiment;
    case 'choose':
      return { ...step.experiment, [step.vary.param]: value ?? step.vary.values[0] };
    case 'overlay':
      throw new RangeError(`overlay step has no experiment: ${step.id}`);
    case 'scene':
      throw new RangeError(`scene step has no experiment: ${step.id}`);
    case 'paper':
      throw new RangeError(`paper step has no experiment: ${step.id}`);
  }
}

export function displayValue(step, value) {
  return Math.round(value * step.vary.scale * 10) / 10;
}

function sampleXs(domain) {
  const [first, last] = domain;
  return Array.from(
    { length: CURVE_SAMPLES },
    (_, i) => first + ((last - first) * i) / (CURVE_SAMPLES - 1),
  );
}

function yAxisMax(points, curve) {
  const top = Math.max(...points.map((p) => p.y), ...curve.map((p) => p.y));
  return Math.ceil((top * Y_AXIS_HEADROOM) / Y_AXIS_STEP) * Y_AXIS_STEP;
}

export function runStep(chapter, step, seed, value = null, law = step.law) {
  const experiment = stepExperiment(chapter, step, value);
  const scoped = { ...chapter, experiment };
  const kind = kindOf(chapter);
  const points = kind.points(scoped, seed);
  const curve = kind.curve(scoped, law, sampleXs(kind.domain(scoped)));
  const { holds, worst } = kind.judge(scoped, points, law);
  return { experiment, points, curve, holds, worst, yMax: yAxisMax(points, curve) };
}

function shownValue(step, value) {
  if (!step.vary) return step.params.wavelength ?? null;
  return displayValue(step, value ?? step.vary.values[0]);
}

export function overlayRuns(chapter, step, seed, chosen = {}) {
  return step.on.map((id) => {
    const earlier = chapter.steps.find((s) => s.id === id);
    const value = chosen[id] ?? null;
    return {
      id,
      person: earlier.person,
      value: shownValue(earlier, value),
      ...runStep(chapter, earlier, seed, value, step.law),
    };
  });
}

export function betOutcome(bet, holds) {
  if (bet === 'unknown') return 'watched';
  return (bet === 'yes') === holds ? 'right' : 'wrong';
}
