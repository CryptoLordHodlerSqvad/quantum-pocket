import { LAWS, signalRatio } from '../engine/radiation.js';
import { createStream } from '../engine/rng.js';

const KELVIN_OFFSET = 273.15;
const TWO_PI = 2 * Math.PI;

export function celsius(kelvin) {
  return kelvin - KELVIN_OFFSET;
}

export function ratio(lawName, experiment, T) {
  if (!Object.hasOwn(LAWS, lawName)) {
    throw new RangeError(`unknown law: ${lawName}`);
  }
  return signalRatio(LAWS[lawName], experiment.wavelength, T, {
    thermopile: experiment.thermopile,
    reference: experiment.reference,
  });
}

export function gaussian(event) {
  const u1 = 1 - event.next();
  const u2 = event.next();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TWO_PI * u2);
}

export function measurePoints(experiment, seed) {
  const stream = createStream(seed, 'physics');
  return Object.freeze(
    experiment.temperatures.map((T, i) =>
      Object.freeze({
        temperature: T,
        celsius: celsius(T),
        value:
          ratio('planck', experiment, T) +
          experiment.noise * gaussian(stream.event(i)),
        sigma: experiment.noise,
      }),
    ),
  );
}

export function lawCurve(lawName, experiment, temperatures) {
  return temperatures.map((T) => ({
    temperature: T,
    celsius: celsius(T),
    value: ratio(lawName, experiment, T),
  }));
}

export function answer(chapter, points) {
  const { temperature } = chapter.prediction.axis;
  const point = points.find((p) => Math.abs(p.temperature - temperature) < 1e-6);
  if (!point) return null;
  return {
    value: point.value,
    error: point.sigma,
    params: { temperature: Math.round(celsius(temperature)) },
  };
}

function scorePoint(point, lawName, experiment) {
  const predicted = ratio(lawName, experiment, point.temperature);
  return {
    temperature: point.temperature,
    celsius: point.celsius,
    measured: point.value,
    predicted,
    sigmas: Math.abs(point.value - predicted) / point.sigma,
  };
}

export function judge(points, lawName, experiment, sigmaLimit = 4) {
  const worst = points
    .map((point) => scorePoint(point, lawName, experiment))
    .reduce((a, b) => (b.sigmas > a.sigmas ? b : a));
  return { holds: worst.sigmas <= sigmaLimit, worst };
}

export const kind = Object.freeze({
  total: (chapter) => chapter.experiment.temperatures.length,
  points: (chapter, seed) =>
    Object.freeze(
      measurePoints(chapter.experiment, seed).map((point) =>
        Object.freeze({ ...point, x: point.temperature, y: point.value }),
      ),
    ),
  curve: (chapter, formula, xs = chapter.experiment.temperatures) =>
    lawCurve(formula, chapter.experiment, xs).map((point) => ({
      x: point.temperature,
      y: point.value,
    })),
  judge: judgeChapter,
  domain: (chapter) => [chapter.experiment.temperatures[0], chapter.experiment.temperatures.at(-1)],
  range: () => [0, 1.8],
  thumbKeys: Object.freeze({ x: 'chapter.thumbX', y: 'chapter.thumbY' }),
});

function judgeChapter(chapter, points, formula) {
  return judge(points, formula, chapter.experiment);
}
