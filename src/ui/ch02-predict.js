import { sampleWorkFunction } from '../chapters/ch02.js';
import { createValuePredict } from './value-predict.js';

export function createEnergyPredict(options) {
  const wavelength = Math.round(options.chapter.prediction.axis.wavelength * 1e9);
  const workFunction = sampleWorkFunction(options.chapter);
  return createValuePredict({ ...options, params: { wavelength, workFunction } });
}
