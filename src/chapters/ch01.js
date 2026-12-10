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
