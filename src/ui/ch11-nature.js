import { createChart, niceTicks } from './chart.js';
import { element } from './chapter-views.js';
import { clicksTop, expected, formulaVisibility, xMax } from '../chapters/ch11.js';
import { idealVisibility } from '../chapters/ch11-photons.js';
import { formatNumber } from '../i18n/format.js';
import { formatTimes, GUESS_DECIMALS } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight, sameCurve } from './nature-rules.js';
import { gapParts, holdsParts } from './verdict-parts.js';
import { verdictLabel } from './stamp.js';
import { clickRow, countRow, estimateRow, liveRegion, traceLegend } from './ch11-rows.js';

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function hasOtherGhost(chosen, ghost) {
  return Boolean(ghost) && !hasMark(ghost) && !sameCurve(chosen, ghost);
}

function setPair(chart, chapter, v, id, curveClass) {
  chart.setCurve(`${id}-1`, expected(chapter, v, 1), curveClass);
  chart.setCurve(`${id}-2`, expected(chapter, v, 2), curveClass);
}

function setGhost(chart, chapter, chosen, ghost) {
  if (hasMark(ghost)) {
    setPair(chart, chapter, ghost.mark.value, 'ghost', 'curve-ghost mark');
  } else if (hasOtherGhost(chosen, ghost)) {
    const v = formulaVisibility(chapter, ghost.formula);
    if (v !== null) setPair(chart, chapter, v, 'ghost', 'curve-ghost');
  }
}

function ticks(lang, [min, max], step) {
  return niceTicks(min, max, step).map((value) => ({ value, label: formatNumber(lang, value) }));
}

export function clicksChart({ doc, t, chapter, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const chart = createChart({
    doc,
    x: [0, xMax(chapter)],
    y: [0, clicksTop(chapter)],
    labels: { x: t('ch11.axisX'), y: t('ch11.axisY') },
    ticks: {
      x: ticks(lang, [0, xMax(chapter)], 0.5),
      y: ticks(lang, [0, clicksTop(chapter)], 10),
    },
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
    className: 'chart chart-clicks',
  });
  const v = formulaVisibility(chapter, chosen.formula);
  if (v !== null) setPair(chart, chapter, v, 'hypothesis', 'curve-hypothesis');
  setGhost(chart, chapter, chosen, ghost);
  drawCurves(chart.element);
  return chart;
}

export function traceLines(chart, steps) {
  chart.setCurve(
    'trace-1',
    steps.map((s) => ({ x: s.x, y: s.d1 })),
    'curve-trace d1',
  );
  chart.setCurve(
    'trace-2',
    steps.map((s) => ({ x: s.x, y: s.d2 })),
    'curve-trace d2',
  );
}

function legends({ doc, t, chapter, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const mine = element(doc, 'p', null, 'legend-hypothesis');
  mine.textContent = t('chapter.curve', { params: { name: chosen.person } });
  const items = [traceLegend(doc, t), mine];
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch11.ghostMark', {
      params: {
        value: formatTimes(lang, ghost.mark.value, chapter.prediction.axis.decimals ?? GUESS_DECIMALS),
      },
    });
    items.push(mark);
  } else if (hasOtherGhost(chosen, ghost)) {
    const other = element(doc, 'p', null, 'legend-ghost');
    other.textContent = t('chapter.ghost');
    items.push(other);
  }
  return items;
}

export function natureView({ doc, t, chapter, chart, chosen, ghost, count, totals, last }) {
  const view = element(doc, 'div', 'chapter-nature');
  view.append(
    countRow(doc, t, count),
    clickRow(doc, t, totals, last),
    chart.element,
    ...legends({ doc, t, chapter, chosen, ghost }),
    liveRegion(doc),
  );
  return view;
}

function gapText(doc, t, chapter, chosen, verdict) {
  const lang = doc.documentElement.lang;
  return t(`ch11.gap.${chosen.id}`, {
    params: {
      v: formatTimes(lang, verdict.V, 2),
      error: formatTimes(lang, verdict.error, 2),
      sigmas: formatTimes(lang, verdict.sigmas, 1),
      ideal: formatTimes(lang, idealVisibility(chapter), 2),
    },
  });
}

function verdictParts({ doc, t, chapter, chosen, verdict, depth, electrons }) {
  const outcome = verdict.outcome;
  if (!verdict.holds) {
    const gap = gapText(doc, t, chapter, chosen, verdict);
    return gapParts({ doc, t, chapter, chosen, gap, outcome });
  }
  const parts = holdsParts({ doc, t, chapter, depth, outcome });
  return electrons === null ? parts : [...parts, electrons];
}

export function verdictView({
  doc,
  t,
  chapter,
  chart,
  chosen,
  ghost,
  verdict,
  depth,
  count,
  totals,
  electrons = null,
}) {
  const view = element(doc, 'div');
  view.append(
    countRow(doc, t, count),
    clickRow(doc, t, totals, null),
    chart.element,
    ...legends({ doc, t, chapter, chosen, ghost }),
    estimateRow(doc, t, verdict),
    verdictLabel(doc, t, chosen),
    ...verdictParts({ doc, t, chapter, chosen, verdict, depth, electrons }),
  );
  return view;
}
