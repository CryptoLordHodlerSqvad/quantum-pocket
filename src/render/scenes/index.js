import { blackbodyBench } from './ch01-blackbody.js';

const BENCH_MODELS = Object.freeze({ radiation: blackbodyBench });

export function benchModelsFor(engine) {
  if (!Object.hasOwn(BENCH_MODELS, engine)) throw new RangeError(`no bench models for engine ${engine}`);
  return BENCH_MODELS[engine];
}
