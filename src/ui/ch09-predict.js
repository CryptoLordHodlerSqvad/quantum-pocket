import { createValuePredict } from './value-predict.js';
import { formatTimes } from './predict-axis.js';
import { radiusAboveCm } from '../chapters/ch09-track.js';

export function createTrackPredict(context) {
  const lang = context.doc.documentElement.lang;
  const radius = formatTimes(lang, radiusAboveCm(context.chapter), 1);
  return createValuePredict({ ...context, params: { radius } });
}
