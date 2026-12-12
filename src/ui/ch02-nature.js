import { createChart } from './chart.js';
import { element } from './chapter-views.js';
import { kindOf } from '../chapters/kinds.js';
import { frequencyTHz } from '../chapters/ch02.js';
import { formatNumber } from '../i18n/format.js';
import { moreButton } from './more.js';
import { formatTimes } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight, sameCurve } from './chapter-result.js';

const MARK_HALF_SPAN = 20;
const CROSS = 0.1;
const CROSS_HALF_X = 12;
const CROSS_HALF_Y = 0.1;
const X_TICKS = [400, 500, 600, 700, 800];
const Y_TICKS = [0, 1, 2, 3];

export function hasCurve(chapter, formula) {
  return kindOf(chapter).curve(chapter, formula).length > 0;
}

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function curvesOf(chapter, chosen, ghost) {
  const kind = kindOf(chapter);
  const curve = kind.curve(chapter, chosen.formula);
  const ghostCurve =
    ghost && !ghost.mark && !sameCurve(chosen, ghost) ? kind.curve(chapter, ghost.formula) : [];
  return { curve, ghostCurve };
}

function markSegment(chapter, value) {
  const f = frequencyTHz(chapter.prediction.axis.wavelength);
  return [
    { x: f - MARK_HALF_SPAN, y: value },
    { x: f + MARK_HALF_SPAN, y: value },
  ];
}

export function lightChart({ doc, t, chapter, chosen, ghost }) {
  const kind = kindOf(chapter);
  const lang = doc.documentElement.lang;
  const label = (value) => formatNumber(lang, value);
  const chart = createChart({
    doc,
    x: kind.domain(chapter),
    y: kind.range(chapter),
    labels: { x: t('ch02.axisX'), y: t('ch02.axisY') },
    ticks: {
      x: X_TICKS.map((value) => ({ value, label: label(value) })),
      y: Y_TICKS.map((value) => ({ value, label: label(value) })),
    },
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
  });
  const { curve, ghostCurve } = curvesOf(chapter, chosen, ghost);
  if (hasCurve(chapter, chosen.formula)) chart.setCurve('hypothesis', curve, 'curve-hypothesis');
  if (hasMark(ghost)) {
    chart.setCurve('ghost', markSegment(chapter, ghost.mark.value), 'curve-ghost mark');
  } else if (ghostCurve.length > 0) {
    chart.setCurve('ghost', ghostCurve, 'curve-ghost');
  }
  drawCurves(chart.element);
  return chart;
}

export function showLight(chart, point) {
  if (point.emitted) {
    chart.addPoint({ x: point.x, y: point.y, sigma: 0 });
    return;
  }
  const low = CROSS - CROSS_HALF_Y;
  const high = CROSS + CROSS_HALF_Y;
  const left = point.x - CROSS_HALF_X;
  const right = point.x + CROSS_HALF_X;
  chart.setCurve(`miss-${point.id}-a`, [{ x: left, y: low }, { x: right, y: high }], 'chart-miss');
  chart.setCurve(`miss-${point.id}-b`, [{ x: left, y: high }, { x: right, y: low }], 'chart-miss');
}

export function lightRow(doc, t, light, count) {
  const row = element(doc, 'p', 'chapter-count', 'light-row');
  const swatch = element(doc, 'span', null, 'light-swatch');
  swatch.dataset.light = light?.id ?? '';
  swatch.setAttribute('aria-hidden', 'true');
  const name = element(doc, 'span', null, 'light-name');
  const electrons = element(doc, 'span', null, 'light-count');
  if (light) {
    name.textContent = t(`ch02.light.${light.id}`);
    electrons.textContent = t('ch02.electrons', { params: { count } });
  }
  row.append(swatch, name, electrons);
  return row;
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
  const miss = element(doc, 'p', null, 'legend-miss');
  miss.textContent = t('ch02.noElectrons');
  items.push(miss);
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch02.ghostMark', {
      params: { value: formatTimes(lang, ghost.mark.value, 2) },
    });
    items.push(mark);
  } else if (ghostCurve.length > 0) {
    const other = element(doc, 'p', null, 'legend-ghost');
    other.textContent = t('chapter.ghost');
    items.push(other);
  }
  return items;
}

export function natureView({ doc, t, chapter, chart, chosen, ghost, light, count }) {
  const view = element(doc, 'div', 'chapter-nature');
  const live = element(doc, 'p', 'ch02-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  view.append(
    lightRow(doc, t, light, count),
    chart.element,
    ...legends({ doc, t, chapter, chosen, ghost }),
    live,
  );
  return view;
}

export function verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth }) {
  const view = element(doc, 'div');
  view.append(chart.element, ...legends({ doc, t, chapter, chosen, ghost }));
  if (verdict.holds) {
    const stamp = element(doc, 'p', null, 'chapter-stamp holds');
    stamp.textContent = t('chapter.holds');
    const wonder = element(doc, 'p');
    wonder.textContent = t(`${chapter.id}.wonder`);
    const more = moreButton({ doc, t, paragraph: wonder, key: `${chapter.id}.wonder`, depth: depth() });
    view.append(stamp, wonder, more);
    return view;
  }
  const stamp = element(doc, 'p', null, 'chapter-stamp');
  stamp.textContent = t('chapter.notHolds');
  const gap = element(doc, 'p', 'chapter-gap');
  gap.textContent = t('ch02.gap', {
    params: { count: verdict.count, seconds: verdict.seconds },
  });
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  view.append(stamp, gap, hint);
  return view;
}
