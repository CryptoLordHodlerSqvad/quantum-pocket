import { createValuePredict } from './value-predict.js';
import { formatTimes } from './predict-axis.js';

export function createPeakPredict(options) {
  const { chapter } = options;
  const axis = chapter.prediction.axis;
  return createValuePredict({
    ...options,
    params: { lambda0: chapter.experiment.lambda0Pm, angle: axis.angle },
    format: (lang, value) => formatTimes(lang, value, axis.decimals),
  });
}
