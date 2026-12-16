import { BOHR_RADIUS_PM } from '../engine/constants.js';
import { radial, groundProbabilityBeyond, HYDROGEN, lengthUnitPm } from '../engine/hydrogen.js';
import { createOrbitalSampler } from '../engine/orbital-sampler.js';
import { createStream } from '../engine/rng.js';
import { evenGrid } from './spectrum.js';
import { stepKinds, stepShape } from './ch08-steps.js';

export const RANGE_TOP = 25;
export const RING_TOLERANCE_PM = 0.5;
export const SIGMAS = 4;
export const CURVE_SAMPLES = 161;

const SAMPLER = createOrbitalSampler(1, 0, 0);

export function unitPm() {
  return lengthUnitPm(HYDROGEN);
}

export function measure(chapter, seed, count = chapter.prediction.axis.params.count) {
  const stream = createStream(seed, 'physics');
  return Object.freeze(
    Array.from({ length: count }, (_, i) => {
      const p = SAMPLER.sample(stream.event(i));
      return Math.hypot(p.x, p.y, p.z) * unitPm();
    }),
  );
}

export function beyondFraction(chapter) {
  return groundProbabilityBeyond(chapter.prediction.axis.params.radius / unitPm());
}

export function countBeyond(chapter, radii) {
  const { radius } = chapter.prediction.axis.params;
  return radii.filter((r) => r > radius).length;
}

export function answer(chapter, radii) {
  const n = radii.length;
  if (n === 0) return null;
  const b = countBeyond(chapter, radii);
  const { radius, count } = chapter.prediction.axis.params;
  return { value: b, error: Math.sqrt((b * (n - b)) / n), params: { radius, count } };
}

export function binCount(chapter) {
  const { max, bin } = chapter.experiment.distance;
  return Math.round(max / bin);
}

export function stack(chapter, radii) {
  const { bin } = chapter.experiment.distance;
  const bins = binCount(chapter);
  const filled = new Array(bins).fill(0);
  return Object.freeze(
    radii.map((r) => {
      const b = Math.floor(r / bin);
      if (b >= bins) return null;
      const k = filled[b];
      filled[b] += 1;
      return Object.freeze({ x: (b + 0.5) * bin, y: k + 0.5, sigma: 0 });
    }),
  );
}

export function points(chapter, seed) {
  return stack(chapter, measure(chapter, seed)).filter(Boolean);
}

export function expectedPerBin(chapter, r) {
  const { bin } = chapter.experiment.distance;
  const x = r / unitPm();
  return (chapter.prediction.axis.params.count * bin * radial(1, 0, x) ** 2 * x * x) / unitPm();
}

export function curve(
  chapter,
  formula,
  xs = evenGrid(0, chapter.experiment.distance.max, CURVE_SAMPLES),
) {
  if (formula === 'bohr-radius') {
    return [
      { x: BOHR_RADIUS_PM, y: 0 },
      { x: BOHR_RADIUS_PM, y: RANGE_TOP },
    ];
  }
  if (formula === 'charge-density' || formula === 'position-probability') {
    return xs.map((x) => ({ x, y: expectedPerBin(chapter, x) }));
  }
  return [];
}

function binExpected(chapter, k) {
  const { bin } = chapter.experiment.distance;
  const cumulative = (j) => 1 - groundProbabilityBeyond((j * bin) / unitPm());
  const count = chapter.prediction.axis.params.count;
  return Math.round(count * (cumulative(k + 1) - cumulative(k)));
}

export function thumbPoints(chapter, formula) {
  if (formula !== 'position-probability') return [];
  const { bin } = chapter.experiment.distance;
  return Array.from({ length: binCount(chapter) }).flatMap((_, k) =>
    Array.from({ length: binExpected(chapter, k) }, (_, j) =>
      Object.freeze({ x: (k + 0.5) * bin, y: j + 0.5, sigma: 0 }),
    ),
  );
}

function holdsFor(formula, radii, { radius, fraction, sigma, beyond, expected }) {
  if (formula === 'bohr-radius') {
    return radii.every((r) => Math.abs(r - BOHR_RADIUS_PM) <= RING_TOLERANCE_PM);
  }
  if (formula === 'charge-density') {
    return radii.every((r) => Math.abs((r > radius ? 1 : 0) - fraction) < 1e-9);
  }
  if (formula === 'position-probability') {
    return Math.abs(beyond - expected) <= SIGMAS * sigma;
  }
  return false;
}

export function judge(chapter, radii, formula) {
  const count = radii.length;
  const beyond = countBeyond(chapter, radii);
  const fraction = beyondFraction(chapter);
  const expected = count * fraction;
  const sigma = Math.sqrt(count * fraction * (1 - fraction));
  const { radius } = chapter.prediction.axis.params;
  const holds = holdsFor(formula, radii, { radius, fraction, sigma, beyond, expected });
  return {
    holds,
    worst: {
      count,
      beyond,
      within: count - beyond,
      expected: Math.round(expected),
      fraction,
      radius,
      orbit: BOHR_RADIUS_PM,
    },
  };
}

export function total(chapter) {
  return chapter.prediction.axis.params.count;
}

function stepKindFor(chapter) {
  const shape = stepShape(chapter.experiment);
  return shape === null ? null : stepKinds[shape];
}

function dispatch(name, bench) {
  return (chapter, ...args) => {
    const step = stepKindFor(chapter);
    return step ? step[name](chapter, ...args) : bench(chapter, ...args);
  };
}

export const kind = Object.freeze({
  total,
  points: dispatch('points', points),
  curve: dispatch('curve', curve),
  judge: dispatch('judge', judge),
  thumbPoints,
  domain: dispatch('domain', (chapter) => [0, chapter.experiment.distance.max]),
  range: dispatch('range', () => [0, RANGE_TOP]),
  thumbKeys: Object.freeze({ x: 'ch08.thumbX', y: 'ch08.thumbY' }),
});
