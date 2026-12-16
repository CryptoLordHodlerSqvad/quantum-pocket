import { createChart, niceTicks } from './chart.js';
import { celsius } from '../chapters/ch01.js';
import { element, roundTo, pointsInto, curveData } from './chapter-views.js';
import { formatNumber } from '../i18n/format.js';
import { moreButton } from './more.js';
import { formatTimes, GUESS_DECIMALS } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { sameCurve, natureHeight } from './nature-rules.js';
import { outcomeLine } from './outcome-line.js';
import { stamp as stampOf, verdictLabel } from './stamp.js';
import { drawHistorical, historicalLegends, historicalPoints } from './historical.js';

const MARK_HALF_SPAN = 90;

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
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
  });
  chart.setCurve('hypothesis', curveData(experiment, chosen.formula, temperatures), 'curve-hypothesis');
  if (ghost?.mark) {
    const { temperature, value } = ghost.mark;
    chart.setCurve(
      'ghost',
      [
        { x: temperature - MARK_HALF_SPAN, y: value },
        { x: temperature + MARK_HALF_SPAN, y: value },
      ],
      'curve-ghost mark',
    );
  } else if (ghost && !sameCurve(chosen, ghost)) {
    chart.setCurve('ghost', curveData(experiment, ghost.formula, temperatures), 'curve-ghost');
  }
  drawCurves(chart.element);
  return chart;
}

export function legendsView({ doc, t, chosen, ghost }) {
  if (sameCurve(chosen, ghost)) {
    const mine = element(doc, 'p', null, 'legend-hypothesis');
    mine.textContent = t('chapter.curveMine', { params: { name: chosen.person } });
    return [mine];
  }
  const legend = element(doc, 'p', null, 'legend-hypothesis');
  legend.textContent = t('chapter.curve', { params: { name: chosen.person } });
  if (!ghost) return [legend];
  const ghostLegend = element(doc, 'p', null, 'legend-ghost');
  ghostLegend.textContent = ghost.mark
    ? t('chapter.ghostMark', {
        params: { value: formatTimes(doc.documentElement.lang, ghost.mark.value, GUESS_DECIMALS) },
      })
    : t('chapter.ghost');
  return [legend, ghostLegend];
}

export function natureView({ doc, t, chapter, chart, chosen, ghost, shown }) {
  const view = element(doc, 'div', 'chapter-nature');
  const count = element(doc, 'p', 'chapter-count');
  count.setAttribute('aria-live', 'polite');
  pointsInto(count, t, shown, chapter.experiment.temperatures.length);
  count.setAttribute('aria-atomic', 'true');
  view.append(chart.element, ...legendsView({ doc, t, chosen, ghost }), count);
  return view;
}

export function verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth }) {
  const view = element(doc, 'div');
  const points = historicalPoints(chapter, depth());
  drawHistorical(chart, points);
  view.append(
    chart.element,
    ...legendsView({ doc, t, chosen, ghost }),
    ...historicalLegends({ doc, t, chapter, points, depth: depth() }),
  );
  const line = outcomeLine({ doc, t, chapter, outcome: verdict.outcome });
  if (verdict.holds) {
    const stamp = stampOf(doc, t, true);
    const wonder = element(doc, 'p');
    wonder.textContent = t(`${chapter.id}.wonder`);
    const more = moreButton({ doc, t, paragraph: wonder, key: `${chapter.id}.wonder`, depth: depth() });
    view.append(verdictLabel(doc, t, chosen), stamp, ...(line ? [line] : []), wonder, more);
    return view;
  }
  const stamp = stampOf(doc, t, false);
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
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`, {
    params: { sigmas: formatTimes(doc.documentElement.lang, verdict.sigmas, 0) },
  });
  view.append(verdictLabel(doc, t, chosen), stamp, ...(line ? [line] : []), gap, hint);
  return view;
}

