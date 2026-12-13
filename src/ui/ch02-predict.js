import { element, button } from './chapter-views.js';
import { sampleWorkFunction } from '../chapters/ch02.js';
import {
  stepFor,
  GUESS_DECIMALS,
  snapValue,
  formatTimes,
  rangeInput,
} from './predict-axis.js';

export function createEnergyPredict({ doc, t, chapter, depth, onPick }) {
  const axis = chapter.prediction.axis;
  const step = stepFor(axis, depth);
  const lang = doc.documentElement.lang;
  const wavelength = Math.round(axis.wavelength * 1e9);
  const workFunction = sampleWorkFunction(chapter);
  let current = axis.start;

  const view = element(doc, 'div', 'predict-axis');
  const question = element(doc, 'p', 'predict-question');
  question.textContent = t(axis.key, { depth, params: { wavelength, workFunction } });
  const readout = element(doc, 'p', 'predict-value');
  const range = rangeInput(doc, axis, step, current);

  const set = (value) => {
    current = snapValue(axis, step, value);
    const formatted = formatTimes(lang, current, GUESS_DECIMALS);
    readout.textContent = t('ch02.predict.value', { params: { value: formatted } });
    range.value = String(current);
    const valueText = t('ch02.predict.valueText', { params: { value: formatted } });
    range.setAttribute('aria-valuetext', valueText);
    range.setAttribute('aria-label', valueText);
  };

  const less = button(doc, '−', () => set(current - step));
  less.id = 'predict-less';
  less.setAttribute('aria-label', t('predict.less'));
  const more = button(doc, '+', () => set(current + step));
  more.id = 'predict-more';
  more.setAttribute('aria-label', t('predict.more'));
  range.addEventListener('input', () => set(Number(range.value)));

  const row = element(doc, 'div', null, 'explore-row predict-row');
  row.append(less, range, more);

  const lock = button(doc, t('predict.lock'), () => onPick(current));
  lock.id = 'predict-lock';
  const unknown = button(doc, t('ch02.choice.unknown'), () => onPick('unknown'));
  unknown.id = 'predict-unknown';
  unknown.className = 'more';

  set(axis.start);
  view.append(question, readout, row, lock, unknown);
  return { element: view, value: () => current };
}
