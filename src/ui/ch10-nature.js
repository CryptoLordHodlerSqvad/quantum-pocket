import { createChart, niceTicks } from './chart.js';
import { element } from './chapter-views.js';
import { countRow, estimateRow, flashRow, liveRegion, sidesRow, wallLegend } from './ch10-rows.js';
import { formatNumber } from '../i18n/format.js';
import { formatTimes, GUESS_DECIMALS } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight, sameCurve } from './nature-rules.js';
import { gapParts, holdsParts } from './verdict-parts.js';
import { verdictLabel } from './stamp.js';
import { drawHistorical, historicalLegends, historicalPoints } from './historical.js';
import { curve, pairTicks, xOf } from '../chapters/ch10.js';
import { FIRST_ROUND, idealS } from '../chapters/ch10-pairs.js';

const CRACK = [
  [-0.12, 0.2],
  [0.06, 0.06],
  [-0.06, -0.06],
  [0.12, -0.2],
];

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function hasOtherGhost(chosen, ghost) {
  return Boolean(ghost) && !hasMark(ghost) && !sameCurve(chosen, ghost);
}

function setGhost(chart, chapter, chosen, ghost, x) {
  if (hasMark(ghost)) {
    const y = ghost.mark.value;
    chart.setCurve('ghost', [{ x: x[0], y }, { x: x[1], y }], 'curve-ghost mark');
  } else if (hasOtherGhost(chosen, ghost)) {
    chart.setCurve('ghost', curve(chapter, ghost.formula), 'curve-ghost');
  }
}

export function pairsChart({ doc, t, chapter, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const x = [xOf(FIRST_ROUND), xOf(chapter.experiment.run.pairs)];
  const y = chapter.experiment.run.rangeS;
  const chart = createChart({
    doc,
    x,
    y,
    labels: { x: t('ch10.axisX'), y: t('ch10.axisY') },
    ticks: {
      x: pairTicks(chapter).map((value) => ({
        value: xOf(value),
        label: formatNumber(lang, value),
      })),
      y: niceTicks(y[0], y[1], 1).map((value) => ({ value, label: formatNumber(lang, value) })),
    },
    reference: chapter.experiment.wallS,
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
    className: 'chart chart-bell',
  });
  chart.setCurve('hypothesis', curve(chapter, chosen.formula), 'curve-hypothesis');
  setGhost(chart, chapter, chosen, ghost, x);
  drawCurves(chart.element);
  return chart;
}

export function estimateLine(chart, points) {
  chart.setCurve(
    'estimate',
    points.map((p) => ({ x: xOf(p.pairs), y: p.S })),
    'curve-estimate',
  );
}

export function addCheckpoint(chart, point) {
  chart.addPoint({ x: xOf(point.pairs), y: point.S, sigma: point.error });
}

export function crackMark(chart, chapter, pairs) {
  const x = xOf(pairs);
  const wall = chapter.experiment.wallS;
  chart.setCurve(
    'crack',
    CRACK.map(([dx, dy]) => ({ x: x + dx, y: wall + dy })),
    'curve-crack',
  );
}

function legends({ doc, t, chapter, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const hypothesis = element(doc, 'p', null, 'legend-hypothesis');
  hypothesis.textContent = t(`ch10.curve.${chosen.id}`);
  const items = [wallLegend(doc, t, chapter), hypothesis];
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    const decimals = chapter.prediction.axis.decimals ?? GUESS_DECIMALS;
    mark.textContent = t('ch10.ghostMark', {
      params: { value: formatTimes(lang, ghost.mark.value, decimals) },
    });
    items.push(mark);
  } else if (hasOtherGhost(chosen, ghost)) {
    const other = element(doc, 'p', null, 'legend-ghost');
    other.textContent = t('chapter.ghost');
    items.push(other);
  }
  return items;
}

export function natureView({ doc, t, chapter, chart, chosen, ghost, count, estimate, shares, last }) {
  const view = element(doc, 'div', 'chapter-nature');
  view.append(
    countRow(doc, t, count),
    estimateRow(doc, t, estimate),
    flashRow(doc, t, last),
    sidesRow(doc, t, shares),
    chart.element,
    ...legends({ doc, t, chapter, chosen, ghost }),
    liveRegion(doc),
  );
  return view;
}

function verdictParts({ doc, t, chapter, chosen, verdict, depth }) {
  const outcome = verdict.outcome;
  if (verdict.holds) return holdsParts({ doc, t, chapter, depth, outcome });
  const lang = doc.documentElement.lang;
  const gap = t(`ch10.gap.${chosen.id}`, {
    params: {
      s: formatTimes(lang, verdict.S, 2),
      error: formatTimes(lang, verdict.error, 2),
      sigmas: formatTimes(lang, verdict.sigmas, 1),
      wall: chapter.experiment.wallS,
      ideal: formatTimes(lang, idealS(chapter), 2),
    },
  });
  return gapParts({ doc, t, chapter, chosen, gap, outcome });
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
  estimate,
  shares,
}) {
  const view = element(doc, 'div');
  const points = historicalPoints(chapter, depth());
  drawHistorical(chart, points);
  view.append(
    countRow(doc, t, count),
    estimateRow(doc, t, estimate),
    sidesRow(doc, t, shares),
    chart.element,
    ...legends({ doc, t, chapter, chosen, ghost }),
    ...historicalLegends({ doc, t, chapter, points, depth: depth() }),
    verdictLabel(doc, t, chosen),
    ...verdictParts({ doc, t, chapter, chosen, verdict, depth }),
  );
  return view;
}
