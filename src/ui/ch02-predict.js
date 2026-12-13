import { element } from './chapter-views.js';
import { sampleWorkFunction } from '../chapters/ch02.js';
import { stepFor, GUESS_DECIMALS, formatTimes, markControls } from './predict-axis.js';

export function createEnergyPredict({ doc, t, chapter, depth, onPick }) {
  const axis = chapter.prediction.axis;
  const step = stepFor(axis, depth);
  const lang = doc.documentElement.lang;
  const wavelength = Math.round(axis.wavelength * 1e9);
  const workFunction = sampleWorkFunction(chapter);

  const view = element(doc, 'div', 'predict-axis');
  const question = element(doc, 'p', 'predict-question');
  question.textContent = t(axis.key, { depth, params: { wavelength, workFunction } });
  const readout = element(doc, 'p', 'predict-value');

  const show = (current, range) => {
    const formatted = formatTimes(lang, current, GUESS_DECIMALS);
    readout.textContent = t('ch02.predict.value', { params: { value: formatted } });
    const valueText = t('ch02.predict.valueText', { params: { value: formatted } });
    range.setAttribute('aria-valuetext', valueText);
    range.setAttribute('aria-label', valueText);
  };

  const controls = markControls({ doc, t, chapter, axis, step, onPick, show });
  view.append(question, readout, ...controls.nodes);
  return { element: view, value: controls.value };
}
