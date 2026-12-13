import { createChart, niceTicks } from './chart.js';
import { element, roundTo } from './chapter-views.js';
import { kindOf } from '../chapters/kinds.js';
import { formatNumber } from '../i18n/format.js';
import { moreButton } from './more.js';
import { formatTimes } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight, sameCurve } from './nature-rules.js';
import { outcomeLine } from './outcome-line.js';

export const MARK_HALF_SPAN = 5;
export const X_TICK = 30;
export const Y_TICK = 1;
export const VALUE_DECIMALS = 1;

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

export function markY(chapter, value) {
  return Math.max(Math.log10(value), kindOf(chapter).range(chapter)[0]);
}

function curvesOf(chapter, chosen, ghost) {
  const kind = kindOf(chapter);
  const curve = kind.curve(chapter, chosen.formula);
  const ghostCurve =
    ghost && !ghost.mark && !sameCurve(chosen, ghost) ? kind.curve(chapter, ghost.formula) : [];
  return { curve, ghostCurve };
}

function markSegment(chapter, value) {
  const beyond = chapter.experiment.beyond.angle;
  const y = markY(chapter, value);
  return [
    { x: beyond - MARK_HALF_SPAN, y },
    { x: beyond + MARK_HALF_SPAN, y },
  ];
}

export function scatterChart({ doc, t, chapter, chosen, ghost }) {
  const kind = kindOf(chapter);
  const lang = doc.documentElement.lang;
  const x = kind.domain(chapter);
  const y = kind.range(chapter);
  const ticks = (from, to, step, label) =>
    niceTicks(from, to, step).map((value) => ({ value, label: label(value) }));
  const chart = createChart({
    doc,
    x,
    y,
    labels: { x: t('ch03.axisX'), y: t('ch03.axisY') },
    ticks: {
      x: ticks(...x, X_TICK, (value) => formatNumber(lang, value)),
      y: ticks(...y, Y_TICK, (value) => formatNumber(lang, 10 ** value)),
    },
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
  });
  const { curve, ghostCurve } = curvesOf(chapter, chosen, ghost);
  if (curve.length > 0) chart.setCurve('hypothesis', curve, 'curve-hypothesis');
  if (hasMark(ghost)) {
    chart.setCurve('ghost', markSegment(chapter, ghost.mark.value), 'curve-ghost mark');
  } else if (ghostCurve.length > 0) {
    chart.setCurve('ghost', ghostCurve, 'curve-ghost');
  }
  drawCurves(chart.element);
  return chart;
}

export function showMeasured(chart, points) {
  for (const { x, y, sigma } of points) chart.addPoint({ x, y, sigma });
}

function countTexts(t, fired, back) {
  return {
    fired: t('ch03.fired', { params: { count: fired } }),
    back: t('ch03.back', { params: { count: back } }),
  };
}

export function countRow(doc, t, fired, back) {
  const texts = countTexts(t, fired, back);
  const row = element(doc, 'p', 'chapter-count', 'ch03-count');
  const firedNode = element(doc, 'span', null, 'ch03-fired');
  firedNode.textContent = texts.fired;
  const backNode = element(doc, 'span', null, 'ch03-back');
  backNode.textContent = texts.back;
  row.append(firedNode, backNode);
  return row;
}

export function showCounts(doc, t, fired, back) {
  const row = doc.getElementById('chapter-count');
  if (!row) return;
  const texts = countTexts(t, fired, back);
  row.querySelector('.ch03-fired').textContent = texts.fired;
  row.querySelector('.ch03-back').textContent = texts.back;
}

export function gapText(t, chosen, verdict) {
  return t(`ch03.gap.${chosen.id}`, {
    params: {
      count: verdict.count,
      total: verdict.total,
      zeros: verdict.zeros,
      thomson: verdict.thomson,
      expected: roundTo(verdict.expected, VALUE_DECIMALS),
    },
  });
}

function legends({ doc, t, chapter, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const { curve, ghostCurve } = curvesOf(chapter, chosen, ghost);
  const items = [];
  if (curve.length > 0) {
    const mine = element(doc, 'p', null, 'legend-hypothesis');
    mine.textContent = t('chapter.curve', { params: { name: chosen.person } });
    items.push(mine);
  }
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch03.ghostMark', {
      params: { value: formatTimes(lang, ghost.mark.value, VALUE_DECIMALS) },
    });
    items.push(mark);
  } else if (ghostCurve.length > 0) {
    const other = element(doc, 'p', null, 'legend-ghost');
    other.textContent = t('chapter.ghost');
    items.push(other);
  }
  return items;
}

function note(doc, t) {
  const node = element(doc, 'p', null, 'ch03-note');
  node.textContent = t('ch03.tracksNote');
  return node;
}

export function natureView({ doc, t, chapter, chart, chosen, ghost, tracks, fired, back }) {
  const view = element(doc, 'div', 'chapter-nature');
  const live = element(doc, 'div', 'ch03-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  view.append(
    countRow(doc, t, fired, back),
    tracks.element,
    note(doc, t),
    chart.element,
    ...legends({ doc, t, chapter, chosen, ghost }),
    live,
  );
  return view;
}

function holdsStamp(doc, t, chapter, depth) {
  const stamp = element(doc, 'p', null, 'chapter-stamp holds');
  stamp.textContent = t('chapter.holds');
  const wonder = element(doc, 'p');
  wonder.textContent = t(`${chapter.id}.wonder`);
  const more = moreButton({ doc, t, paragraph: wonder, key: `${chapter.id}.wonder`, depth: depth() });
  return [stamp, wonder, more];
}

function notHoldsStamp(doc, t, chapter, chosen, verdict) {
  const stamp = element(doc, 'p', null, 'chapter-stamp');
  stamp.textContent = t('chapter.notHolds');
  const gap = element(doc, 'p', 'chapter-gap');
  gap.textContent = gapText(t, chosen, verdict);
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  return [stamp, gap, hint];
}

export function verdictView({ doc, t, chapter, chart, chosen, ghost, tracks, verdict, depth }) {
  const view = element(doc, 'div');
  view.append(
    tracks.element,
    note(doc, t),
    chart.element,
    ...legends({ doc, t, chapter, chosen, ghost }),
  );
  const line = outcomeLine({ doc, t, chapter, outcome: verdict.outcome });
  const [stamp, ...rest] = verdict.holds
    ? holdsStamp(doc, t, chapter, depth)
    : notHoldsStamp(doc, t, chapter, chosen, verdict);
  view.append(stamp, ...(line ? [line] : []), ...rest);
  return view;
}
