import { createChart, niceTicks } from './chart.js';
import { celsius } from '../chapters/ch01.js';
import { element, text, roundTo, pointsText, curveData } from './chapter-views.js';
import { formatNumber } from '../i18n/format.js';

const NATURE_Y = [0, 1.8];
const NATURE_Y_TICKS = [0, 0.5, 1, 1.5];
const NATURE_X_STEP = 400;
const KELVIN = 273.15;

export function verdictState({ holds, worst }) {
  return {
    holds,
    temperature: roundTo(worst.celsius, 4),
    measured: roundTo(worst.measured, 4),
    predicted: roundTo(worst.predicted, 4),
    sigmas: roundTo(worst.sigmas, 4),
  };
}

export function natureChart({ doc, t, chapter, chosen, ghost }) {
  const { experiment } = chapter;
  const temperatures = experiment.temperatures;
  const lang = doc.documentElement.lang;
  const label = (value) => formatNumber(lang, value);
  const chart = createChart({
    doc,
    x: [temperatures[0], temperatures.at(-1)],
    y: NATURE_Y,
    labels: {
      x: t('chapter.axisX'),
      y: t('chapter.axisY', { params: { reference: Math.round(celsius(experiment.reference)) } }),
    },
    ticks: {
      x: niceTicks(celsius(temperatures[0]), celsius(temperatures.at(-1)), NATURE_X_STEP).map(
        (c) => ({ value: c + KELVIN, label: label(c) }),
      ),
      y: NATURE_Y_TICKS.map((value) => ({ value, label: label(value) })),
    },
    reference: 1,
  });
  chart.setCurve('hypothesis', curveData(experiment, chosen.formula, temperatures), 'curve-hypothesis');
  if (ghost) {
    chart.setCurve('ghost', curveData(experiment, ghost.formula, temperatures), 'curve-ghost');
  }
  return chart;
}

export function natureView({ doc, t, chapter, chart, chosen, ghost, shown }) {
  const view = element(doc, 'div', 'chapter-nature');
  const legend = element(doc, 'p', null, 'legend-hypothesis');
  legend.textContent = t('chapter.curve', { params: { name: chosen.person } });
  const count = element(doc, 'p', 'chapter-count');
  count.setAttribute('aria-live', 'polite');
  count.textContent = pointsText(t, shown, chapter.experiment.temperatures.length);
  view.append(chart.element, legend);
  if (ghost) {
    const ghostLegend = element(doc, 'p', null, 'legend-ghost');
    ghostLegend.textContent = t('chapter.ghost');
    view.append(ghostLegend);
  }
  view.append(count);
  return view;
}

export function verdictView({ doc, t, chapter, chart, chosen, verdict }) {
  const view = element(doc, 'div');
  view.append(chart.element);
  if (verdict.holds) {
    const stamp = element(doc, 'p', null, 'chapter-stamp holds');
    stamp.textContent = t('chapter.holds');
    const wonder = element(doc, 'p');
    wonder.textContent = t(`${chapter.id}.wonder`);
    view.append(stamp, wonder);
    return view;
  }
  const stamp = element(doc, 'p', null, 'chapter-stamp');
  stamp.textContent = t('chapter.notHolds');
  const gap = element(doc, 'p', 'chapter-gap');
  gap.textContent = t('chapter.gap', {
    params: {
      temperature: Math.round(verdict.temperature),
      measured: roundTo(verdict.measured, 2),
      name: chosen.person,
      predicted: roundTo(verdict.predicted, 2),
    },
  });
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  view.append(stamp, gap, hint);
  return view;
}

function entry(doc, t, tag, className, item) {
  const node = element(doc, tag, null, className);
  const body = element(doc, 'p');
  body.textContent = text(t, item);
  const source = element(doc, 'p', null, 'chapter-source');
  source.textContent = t('chapter.source', { params: { source: item.source } });
  node.append(body, source);
  return node;
}

function anecdoteNode(doc, t, anecdote) {
  const node = entry(doc, t, 'article', 'chapter-anecdote', anecdote);
  if (anecdote.grade === 'told') node.append(note(doc, t('chapter.told')));
  if (anecdote.translation) node.append(note(doc, t('chapter.translated')));
  return node;
}

function note(doc, label) {
  const node = element(doc, 'p', null, 'chapter-note');
  node.textContent = label;
  return node;
}

export function historyView({ doc, t, chapter }) {
  const view = element(doc, 'div');
  view.append(...chapter.history.map((item) => entry(doc, t, 'article', 'chapter-history', item)));
  const heading = element(doc, 'h2');
  heading.textContent = t('chapter.anecdotes');
  view.append(heading, ...chapter.anecdotes.map((anecdote) => anecdoteNode(doc, t, anecdote)));
  return view;
}
