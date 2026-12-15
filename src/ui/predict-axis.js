import { element, button, roundTo } from './chapter-views.js';
import { celsius } from '../chapters/ch01.js';
import { formatNumber } from '../i18n/format.js';

export function stepFor(axis, depth) {
  return axis?.steps?.[depth] ?? null;
}

export const GUESS_DECIMALS = 2;

export function clampToAxis(axis, value) {
  return Math.min(axis.max, Math.max(axis.min, value));
}

export function snapValue(axis, step, value) {
  return roundTo(Math.round(clampToAxis(axis, value) / step) * step, GUESS_DECIMALS);
}

export function formatTimes(lang, value, decimals) {
  return formatNumber(lang, value, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function bar(doc, fillClass, label) {
  const node = element(doc, 'div', null, 'predict-bar');
  const fill = element(doc, 'span', null, fillClass);
  const text = element(doc, 'span', null, 'predict-bar-label');
  text.textContent = label;
  node.append(fill, text);
  return { node, fill };
}

function bars(doc, t, axis, reference, temperature) {
  const node = element(doc, 'div', null, 'predict-bars');
  node.setAttribute('aria-hidden', 'true');
  const label = (value) => t('predict.at', { params: { temperature: value } });
  const referenceBar = bar(doc, 'predict-bar-fill reference', label(reference));
  referenceBar.fill.style.height = `${100 / axis.max}%`;
  const guessBar = bar(doc, 'predict-bar-fill guess', label(temperature));
  node.append(referenceBar.node, guessBar.node);
  return { node, guessFill: guessBar.fill };
}

export function rangeInput(doc, axis, step, current) {
  const range = element(doc, 'input');
  range.id = 'predict-range';
  range.type = 'range';
  range.min = String(axis.min);
  range.max = String(axis.max);
  range.step = String(step);
  range.value = String(current);
  return range;
}

export function markControls({ doc, t, chapter, axis, step, onPick, show }) {
  let current = axis.start;
  const range = rangeInput(doc, axis, step, current);

  const set = (value) => {
    current = snapValue(axis, step, value);
    range.value = String(current);
    show(current, range);
  };

  const less = button(doc, '−', () => set(current - step));
  less.id = 'predict-less';
  less.setAttribute('aria-label', t('predict.less'));
  const more = button(doc, '+', () => set(current + step));
  more.id = 'predict-more';
  more.setAttribute('aria-label', t('predict.more'));
  range.addEventListener('input', () => set(Number(range.value)));

  const row = element(doc, 'div', null, 'explore-row');
  row.append(less, range, more);

  const lock = button(doc, t('predict.lock'), () => onPick(current));
  lock.id = 'predict-lock';
  const unknownChoice = chapter.prediction.choices.find((choice) => choice.hypothesis === null);
  const unknown = button(doc, t(unknownChoice.key), () => onPick(unknownChoice.id));
  unknown.id = 'predict-unknown';
  unknown.className = 'more';

  set(axis.start);
  return { nodes: [row, lock, unknown], value: () => current };
}

export function createAxisPredict({ doc, t, chapter, depth, onPick }) {
  const axis = chapter.prediction.axis;
  const step = stepFor(axis, depth);
  const lang = doc.documentElement.lang;
  const reference = Math.round(celsius(chapter.experiment.reference));
  const temperature = Math.round(celsius(axis.temperature));
  const room = Math.round(celsius(chapter.experiment.thermopile));

  const view = element(doc, 'div', 'predict-axis');
  const question = element(doc, 'p', 'predict-question');
  question.textContent = t(axis.key, { depth, params: { reference, temperature, room } });
  const chart = bars(doc, t, axis, reference, temperature);
  const readout = element(doc, 'p', 'predict-value');

  const show = (current, range) => {
    const formatted = formatTimes(lang, current, GUESS_DECIMALS);
    chart.guessFill.style.height = `${(100 * current) / axis.max}%`;
    readout.textContent = t('predict.times', { params: { value: formatted } });
    const valueText = t('predict.valueText', { params: { value: formatted, reference } });
    range.setAttribute('aria-valuetext', valueText);
    range.setAttribute('aria-label', valueText);
  };

  const controls = markControls({ doc, t, chapter, axis, step, onPick, show });
  view.append(question, chart.node, readout, ...controls.nodes);
  return { element: view, value: controls.value };
}
