import { formatTimes } from './predict-axis.js';

export function countMark(t, chapter, value, lang) {
  const axis = chapter.prediction.axis;
  return t('ch08.predictionMark', {
    params: { ...axis.params, value: formatTimes(lang, value, axis.decimals) },
  });
}
