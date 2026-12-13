import { createValuePredict } from './value-predict.js';
import { axisLines } from '../chapters/ch04.js';
import { formatTimes } from './predict-axis.js';

export function createLinePredict(options) {
  const axis = options.chapter.prediction.axis;
  const lang = options.doc.documentElement.lang;
  const [first, second, third] = axisLines(options.chapter).map((nm) => formatTimes(lang, nm, axis.decimals));
  return createValuePredict({
    ...options,
    params: { first, second, third },
    format: (language, value) => formatTimes(language, value, axis.decimals),
  });
}

export function lineMark(t, chapter, value, lang) {
  return t(`${chapter.id}.predictionMark`, {
    params: { value: formatTimes(lang, value, chapter.prediction.axis.decimals) },
  });
}
