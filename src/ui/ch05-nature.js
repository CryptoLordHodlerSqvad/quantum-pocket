import { createChart, niceTicks } from './chart.js';
import { element } from './chapter-views.js';
import { kindOf } from '../chapters/kinds.js';
import { separationMm } from '../chapters/ch05.js';
import { formatNumber } from '../i18n/format.js';
import { formatTimes, GUESS_DECIMALS } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight, sameCurve } from './nature-rules.js';
import { gapParts, holdsParts } from './verdict-parts.js';
import { verdictLabel } from './stamp.js';

const X_TICK = 0.3;
const Y_TICK = 0.1;

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function hasOtherGhost(chosen, ghost) {
  return Boolean(ghost) && !hasMark(ghost) && !sameCurve(chosen, ghost);
}

function markSegment(value) {
  return [
    { x: 0, y: -value / 2 },
    { x: 0, y: value / 2 },
  ];
}

function ticks(doc, [min, max], step) {
  const lang = doc.documentElement.lang;
  return niceTicks(min, max, step).map((value) => ({ value, label: formatNumber(lang, value) }));
}

function setHypothesis(chart, chapter, chosen) {
  const curveClass = chosen.formula === 'classical' ? 'curve-hypothesis band' : 'curve-hypothesis';
  chart.setCurve('hypothesis', kindOf(chapter).curve(chapter, chosen.formula), curveClass);
}

function setGhost(chart, chapter, chosen, ghost) {
  if (hasMark(ghost)) {
    chart.setCurve('ghost', markSegment(ghost.mark.value), 'curve-ghost mark');
  } else if (hasOtherGhost(chosen, ghost)) {
    chart.setCurve('ghost', kindOf(chapter).curve(chapter, ghost.formula), 'curve-ghost');
  }
}

export function plateChart({ doc, t, chapter, chosen, ghost }) {
  const kind = kindOf(chapter);
  const x = kind.domain(chapter);
  const y = kind.range(chapter);
  const chart = createChart({
    doc,
    x,
    y,
    labels: { x: t('ch05.axisX'), y: t('ch05.axisY') },
    ticks: { x: ticks(doc, x, X_TICK), y: ticks(doc, y, Y_TICK) },
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
    className: 'chart chart-silver',
  });
  setHypothesis(chart, chapter, chosen);
  setGhost(chart, chapter, chosen, ghost);
  drawCurves(chart.element);
  return chart;
}

export function countRow(doc, t, count, developed) {
  const row = element(doc, 'p', 'chapter-count');
  row.textContent = developed ? t('ch05.developed') : t('ch05.atoms', { params: { count } });
  return row;
}

function legends({ doc, t, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const mine = element(doc, 'p', null, 'legend-hypothesis');
  mine.textContent = t('chapter.curve', { params: { name: chosen.person } });
  const items = [mine];
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch05.ghostMark', {
      params: { value: formatTimes(lang, ghost.mark.value, GUESS_DECIMALS) },
    });
    items.push(mark);
  } else if (hasOtherGhost(chosen, ghost)) {
    const other = element(doc, 'p', null, 'legend-ghost');
    other.textContent = t('chapter.ghost');
    items.push(other);
  }
  return items;
}

function liveRegion(doc) {
  const live = element(doc, 'div', 'ch05-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  return live;
}

export function natureView({ doc, t, chart, chosen, ghost, count, developed }) {
  const view = element(doc, 'div', 'chapter-nature');
  view.append(
    countRow(doc, t, count, developed),
    chart.element,
    ...legends({ doc, t, chosen, ghost }),
    liveRegion(doc),
  );
  return view;
}

export function separationLine(doc, t, chapter) {
  const lang = doc.documentElement.lang;
  const line = element(doc, 'p', 'ch05-separation');
  const value = formatTimes(lang, separationMm(chapter), GUESS_DECIMALS);
  line.textContent = t('ch05.separation', { params: { value } });
  return line;
}

export function verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth }) {
  const view = element(doc, 'div');
  view.append(
    chart.element,
    ...legends({ doc, t, chosen, ghost }),
    separationLine(doc, t, chapter),
  );
  const parts = verdict.holds
    ? holdsParts({ doc, t, chapter, depth, outcome: verdict.outcome })
    : gapParts({
        doc,
        t,
        chapter,
        chosen,
        gap: t('ch05.gap', {
          params: { count: verdict.count, upper: verdict.upper, lower: verdict.lower },
        }),
        outcome: verdict.outcome,
      });
  view.append(verdictLabel(doc, t, chosen), ...parts);
  return view;
}
