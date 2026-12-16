import { createChart, niceTicks } from './chart.js';
import { element } from './chapter-views.js';
import { kindOf } from '../chapters/kinds.js';
import { RANGE_TOP, curve } from '../chapters/ch06.js';
import { formatNumber } from '../i18n/format.js';
import { moreButton } from './more.js';
import { outcomeLine } from './outcome-line.js';
import { formatTimes } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight, sameCurve } from './nature-rules.js';
import { stamp as stampOf, verdictLabel } from './stamp.js';
import { drawHistorical, historicalLegends, historicalPoints } from './historical.js';

const X_TICK = 1;
const GAP_DECIMALS = 1;

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function hasOtherGhost(chosen, ghost) {
  return Boolean(ghost) && !hasMark(ghost) && !sameCurve(chosen, ghost);
}

function markSegment(value) {
  return [
    { x: value, y: 0 },
    { x: value, y: RANGE_TOP },
  ];
}

export function spectrumChart({ doc, t, chapter, chosen, ghost, angle = chapter.prediction.axis.angle }) {
  const kind = kindOf(chapter);
  const lang = doc.documentElement.lang;
  const x = kind.domain(chapter);
  const chart = createChart({
    doc,
    x,
    y: kind.range(chapter),
    labels: { x: t('ch06.axisX'), y: t('ch06.axisY') },
    ticks: {
      x: niceTicks(...x, X_TICK).map((value) => ({ value, label: formatNumber(lang, value) })),
      y: [],
    },
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
    className: 'chart chart-spectrum',
  });
  chart.setCurve('hypothesis', curve(chapter, chosen.formula, undefined, angle), 'curve-hypothesis');
  if (hasMark(ghost)) {
    chart.setCurve('ghost', markSegment(ghost.mark.value), 'curve-ghost mark');
  } else if (hasOtherGhost(chosen, ghost)) {
    chart.setCurve('ghost', curve(chapter, ghost.formula, undefined, angle), 'curve-ghost');
  }
  drawCurves(chart.element);
  return chart;
}

export function scanChart({ doc, t, chapter, chosen, ghost, angle, readings, depth = 'explorer' }) {
  const chart = spectrumChart({ doc, t, chapter, chosen, ghost, angle });
  for (const { x, y } of readings) chart.addPoint({ x, y, sigma: 0 });
  drawHistorical(chart, historicalPoints(chapter, depth).filter((p) => p.at.angle === angle));
  return chart;
}

export function countRow(doc, t, count) {
  const row = element(doc, 'p', 'chapter-count');
  row.textContent = t('ch06.readings', { params: { count } });
  return row;
}

function legends({ doc, t, chosen, ghost, decimals }) {
  const lang = doc.documentElement.lang;
  const mine = element(doc, 'p', null, 'legend-hypothesis');
  mine.textContent = t('chapter.curve', { params: { name: chosen.person } });
  const items = [mine];
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch06.ghostMark', {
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

export function natureView({ doc, t, chart, chosen, ghost, count, decimals }) {
  const view = element(doc, 'div', 'chapter-nature');
  const live = element(doc, 'div', 'ch06-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  view.append(
    countRow(doc, t, count),
    chart.element,
    ...legends({ doc, t, chosen, ghost, decimals }),
    live,
  );
  return view;
}

function holdsParts({ doc, t, chapter, depth }) {
  const stamp = stampOf(doc, t, true);
  const wonder = element(doc, 'p');
  wonder.textContent = t(`${chapter.id}.wonder`);
  const more = moreButton({ doc, t, paragraph: wonder, key: `${chapter.id}.wonder`, depth: depth() });
  const unshifted = element(doc, 'p', 'ch06-unshifted');
  unshifted.textContent = t(chapter.unshifted.key);
  const unshiftedMore = moreButton({
    doc,
    t,
    paragraph: unshifted,
    key: chapter.unshifted.key,
    depth: depth(),
  });
  return [stamp, wonder, more, unshifted, unshiftedMore];
}

function gapParts({ doc, t, chapter, chosen, verdict }) {
  const lang = doc.documentElement.lang;
  const stamp = stampOf(doc, t, false);
  const gap = element(doc, 'p', 'chapter-gap');
  const format = (value) => formatTimes(lang, value, GAP_DECIMALS);
  gap.textContent = t('ch06.gap', {
    params: {
      peak: format(verdict.peak),
      shift: format(verdict.shift),
      lambda0: format(verdict.lambda0),
    },
  });
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  return [stamp, gap, hint];
}

export function verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth, decimals, angle, picker = null }) {
  const view = element(doc, 'div');
  const line = outcomeLine({ doc, t, chapter, outcome: verdict.outcome });
  const points = historicalPoints(chapter, depth());
  drawHistorical(chart, points.filter((p) => p.at.angle === angle));
  view.append(
    chart.element,
    ...legends({ doc, t, chosen, ghost, decimals }),
    ...historicalLegends({ doc, t, chapter, points, depth: depth() }),
  );
  if (verdict.holds) {
    const [stamp, ...rest] = holdsParts({ doc, t, chapter, depth });
    view.append(verdictLabel(doc, t, chosen), stamp, ...(line ? [line] : []), ...(picker ? [picker] : []), ...rest);
  } else {
    const [stamp, ...rest] = gapParts({ doc, t, chapter, chosen, verdict });
    view.append(verdictLabel(doc, t, chosen), stamp, ...(line ? [line] : []), ...rest);
  }
  return view;
}
