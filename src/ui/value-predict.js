import { element } from './chapter-views.js';
import { stepFor, GUESS_DECIMALS, formatTimes, markControls } from './predict-axis.js';

export function createValuePredict({
  doc,
  t,
  chapter,
  depth,
  onPick,
  params = chapter.prediction.axis.params ?? {},
  format = (lang, value) => formatTimes(lang, value, chapter.prediction.axis.decimals ?? GUESS_DECIMALS),
}) {
  const axis = chapter.prediction.axis;
  const step = stepFor(axis, depth);
  const lang = doc.documentElement.lang;

  const view = element(doc, 'div', 'predict-axis');
  const question = element(doc, 'p', 'predict-question');
  question.textContent = t(axis.key, { depth, params });
  const readout = element(doc, 'p', 'predict-value');

  const show = (current, range) => {
    const formatted = format(lang, current);
    readout.textContent = t(`${chapter.id}.predict.value`, { params: { value: formatted } });
    const valueText = t(`${chapter.id}.predict.valueText`, { params: { value: formatted } });
    range.setAttribute('aria-valuetext', valueText);
    range.setAttribute('aria-label', valueText);
  };

  const controls = markControls({ doc, t, chapter, axis, step, onPick, show });
  view.append(question, readout, ...controls.nodes);
  return { element: view, value: controls.value };
}
