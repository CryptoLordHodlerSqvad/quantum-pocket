import { createValuePredict } from './value-predict.js';
import { formatTimes } from './predict-axis.js';
import { VALUE_DECIMALS } from './ch03-nature.js';

export function createScatterPredict(options) {
  return createValuePredict({
    ...options,
    format: (lang, value) => formatTimes(lang, value, VALUE_DECIMALS),
  });
}

export function scatterMark(t, chapter, value, lang) {
  return t(`${chapter.id}.predictionMark`, {
    params: { value: formatTimes(lang, value, VALUE_DECIMALS) },
  });
}
