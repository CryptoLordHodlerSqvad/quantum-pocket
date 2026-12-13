import { blackbodyBench } from './ch01-blackbody.js';
import { photoelectricBench } from './ch02-photoelectric.js';
import { scatteringBench } from './ch03-scattering.js';

const BENCH_MODELS = Object.freeze({
  radiation: blackbodyBench,
  photoelectric: photoelectricBench,
  scattering: scatteringBench,
});

export function benchModelsFor(engine) {
  if (!Object.hasOwn(BENCH_MODELS, engine)) throw new RangeError(`no bench models for engine ${engine}`);
  return BENCH_MODELS[engine];
}
