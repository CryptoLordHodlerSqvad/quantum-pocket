import { blackbodyBench } from './ch01-blackbody.js';
import { photoelectricBench } from './ch02-photoelectric.js';
import { scatteringBench } from './ch03-scattering.js';
import { spectrumBench } from './ch04-spectrum.js';
import { sternGerlachBench } from './ch05-stern-gerlach.js';
import { comptonBench } from './ch06-compton.js';
import { diffractionBench } from './ch07-diffraction.js';
import { orbitalBench } from './ch08-orbitals.js';
import { cloudChamberBench } from './ch09-cloud-chamber.js';
import { bellBench } from './ch10-bell.js';
import { machZehnderBench } from './ch11-mach-zehnder.js';

const BENCH_MODELS = Object.freeze({
  radiation: blackbodyBench,
  photoelectric: photoelectricBench,
  scattering: scatteringBench,
  hydrogen: spectrumBench,
  'stern-gerlach': sternGerlachBench,
  compton: comptonBench,
  waves: diffractionBench,
  orbital: orbitalBench,
  classical: cloudChamberBench,
  bell: bellBench,
  interferometer: machZehnderBench,
});

export function benchModelsFor(engine) {
  if (!Object.hasOwn(BENCH_MODELS, engine)) throw new RangeError(`no bench models for engine ${engine}`);
  return BENCH_MODELS[engine];
}
