import { createChart, niceTicks } from './chart.js';
import { element } from './chapter-views.js';
import { kindOf } from '../chapters/kinds.js';
import { formatNumber } from '../i18n/format.js';
import { moreButton } from './more.js';
import { formatTimes } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight, sameCurve } from './nature-rules.js';
import { outcomeLine } from './outcome-line.js';
import { stamp as stampOf, verdictLabel } from './stamp.js';
import { drawHistorical, historicalLegends, historicalPoints } from './historical.js';

const X_TICK = 50;

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function hasOtherGhost(chosen, ghost) {
  return Boolean(ghost) && !hasMark(ghost) && !sameCurve(chosen, ghost);
}

function markSegment(value) {
  return [
    { x: value, y: 0 },
    { x: value, y: 1 },
  ];
}

export function plateChart({ doc, t, chapter, chosen, ghost }) {
  const kind = kindOf(chapter);
  const lang = doc.documentElement.lang;
  const x = kind.domain(chapter);
  const chart = createChart({
    doc,
    x,
    y: kind.range(chapter),
    labels: { x: t('ch04.axisX'), y: t('ch04.axisY') },
    ticks: {
      x: niceTicks(...x, X_TICK).map((value) => ({ value, label: formatNumber(lang, value) })),
      y: [],
    },
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
    className: 'chart chart-plate',
  });
  chart.setCurve('hypothesis', kind.curve(chapter, chosen.formula), 'curve-hypothesis');
  if (hasMark(ghost)) {
    chart.setCurve('ghost', markSegment(ghost.mark.value), 'curve-ghost mark');
  } else if (hasOtherGhost(chosen, ghost)) {
    chart.setCurve('ghost', kind.curve(chapter, ghost.formula), 'curve-ghost');
  }
  drawCurves(chart.element);
  return chart;
}

export function countRow(doc, t, count) {
  const row = element(doc, 'p', 'chapter-count');
  row.textContent = t('ch04.photons', { params: { count } });
  return row;
}

function legends({ doc, t, chosen, ghost, decimals }) {
  const lang = doc.documentElement.lang;
  const mine = element(doc, 'p', null, 'legend-hypothesis');
  mine.textContent = t('chapter.curve', { params: { name: chosen.person } });
  const items = [mine];
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch04.ghostMark', {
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
  const live = element(doc, 'div', 'ch04-live', 'visually-hidden');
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
  return [stamp, wonder, more];
}

function gapParts({ doc, t, chapter, chosen, verdict }) {
  const stamp = stampOf(doc, t, false);
  const gap = element(doc, 'p', 'chapter-gap');
  gap.textContent = t('ch04.gap', {
    params: { count: verdict.count, lines: verdict.lines },
  });
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  return [stamp, gap, hint];
}

export function verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth, decimals }) {
  const view = element(doc, 'div');
  const points = historicalPoints(chapter, depth());
  drawHistorical(chart, points);
  view.append(
    chart.element,
    ...legends({ doc, t, chosen, ghost, decimals }),
    ...historicalLegends({ doc, t, chapter, points, depth: depth() }),
  );
  const line = outcomeLine({ doc, t, chapter, outcome: verdict.outcome });
  const [stamp, ...rest] = verdict.holds
    ? holdsParts({ doc, t, chapter, depth })
    : gapParts({ doc, t, chapter, chosen, verdict });
  view.append(verdictLabel(doc, t, chosen), stamp, ...(line ? [line] : []), ...rest);
  return view;
}
