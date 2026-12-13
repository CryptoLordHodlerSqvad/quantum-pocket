import { element } from './chapter-views.js';
import { axisLines } from '../chapters/ch04.js';
import { stepFor, formatTimes, markControls } from './predict-axis.js';

export function createLinePredict({ doc, t, chapter, depth, onPick }) {
  const axis = chapter.prediction.axis;
  const step = stepFor(axis, depth);
  const lang = doc.documentElement.lang;
  const [first, second, third] = axisLines(chapter).map((nm) => formatTimes(lang, nm, axis.decimals));

  const view = element(doc, 'div', 'predict-axis');
  const question = element(doc, 'p', 'predict-question');
  question.textContent = t(axis.key, { depth, params: { first, second, third } });
  const readout = element(doc, 'p', 'predict-value');

  const show = (current, range) => {
    const value = formatTimes(lang, current, axis.decimals);
    readout.textContent = t('ch04.predict.value', { params: { value } });
    const valueText = t('ch04.predict.valueText', { params: { value } });
    range.setAttribute('aria-valuetext', valueText);
    range.setAttribute('aria-label', valueText);
  };

  const controls = markControls({ doc, t, chapter, axis, step, onPick, show });
  view.append(question, readout, ...controls.nodes);
  return { element: view, value: controls.value };
}
