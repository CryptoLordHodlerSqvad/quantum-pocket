import { createChart, niceTicks } from './chart.js';
import { element } from './chapter-views.js';
import { kindOf } from '../chapters/kinds.js';
import { RANGE_TOP, curve } from '../chapters/ch08.js';
import { formatNumber, pluralKey } from '../i18n/format.js';
import { moreButton } from './more.js';
import { outcomeLine } from './outcome-line.js';
import { formatTimes } from './predict-axis.js';
import { drawCurves } from './details/curve-draw.js';
import { natureHeight } from './nature-rules.js';
import { stamp as stampOf, verdictLabel } from './stamp.js';

export const DOT_RADIUS = 2.5;
const X_TICK = 100;
const Y_TICK = 5;
const GAP_DECIMALS = 1;

function hasMark(ghost) {
  return typeof ghost?.mark?.value === 'number';
}

function samePoints(a, b) {
  return a.length === b.length && a.every((p, i) => p.x === b[i].x && p.y === b[i].y);
}

export function ghostCurve(chapter, chosen, ghost) {
  if (!ghost || hasMark(ghost)) return false;
  return !samePoints(curve(chapter, chosen.formula), curve(chapter, ghost.formula));
}

function ticks(lang, [x0, x1], [y0, y1]) {
  const label = (value) => formatNumber(lang, value);
  return {
    x: niceTicks(x0, x1, X_TICK).map((value) => ({ value, label: label(value) })),
    y: niceTicks(y0, y1, Y_TICK).map((value) => ({ value, label: label(value) })),
  };
}

export function distanceChart({ doc, t, chapter, chosen, ghost }) {
  const kind = kindOf(chapter);
  const lang = doc.documentElement.lang;
  const x = kind.domain(chapter);
  const y = kind.range(chapter);
  const { radius } = chapter.prediction.axis.params;
  const chart = createChart({
    doc,
    x,
    y,
    labels: {
      x: t('ch08.axisX'),
      y: t('ch08.axisY', { params: { bin: chapter.experiment.distance.bin } }),
    },
    ticks: ticks(lang, x, y),
    height: natureHeight(doc.defaultView?.innerHeight ?? 0),
    className: 'chart chart-distance',
  });
  chart.setCurve(
    'radius',
    [
      { x: radius, y: 0 },
      { x: radius, y: RANGE_TOP },
    ],
    'curve-radius',
  );
  chart.setCurve('hypothesis', curve(chapter, chosen.formula), 'curve-hypothesis');
  if (ghostCurve(chapter, chosen, ghost)) {
    chart.setCurve('ghost', curve(chapter, ghost.formula), 'curve-ghost');
  }
  drawCurves(chart.element);
  return chart;
}

export function countText(doc, t, { count, beyond, radius }) {
  return t(pluralKey(doc.documentElement.lang, 'ch08.measured', count), {
    params: { count, beyond, radius },
  });
}

export function countRow(doc, t, { count, beyond, radius }) {
  const row = element(doc, 'p', 'chapter-count');
  row.textContent = countText(doc, t, { count, beyond, radius });
  return row;
}

function hypothesisText(t, chosen) {
  if (chosen.formula === 'charge-density') {
    return t('ch08.curveShape', { params: { name: chosen.person } });
  }
  return t('chapter.curve', { params: { name: chosen.person } });
}

function legends({ doc, t, chapter, chosen, ghost }) {
  const lang = doc.documentElement.lang;
  const { count, radius } = chapter.prediction.axis.params;
  const mine = element(doc, 'p', null, 'legend-hypothesis');
  mine.textContent = hypothesisText(t, chosen);
  const radiusLine = element(doc, 'p', null, 'legend-radius');
  radiusLine.textContent = t('ch08.radiusLine', { params: { radius } });
  const items = [mine, radiusLine];
  if (chosen.formula === 'charge-density') {
    const points = element(doc, 'p', null, 'legend-points');
    points.textContent = t('ch08.pointsLegend');
    items.push(points);
  }
  if (hasMark(ghost)) {
    const mark = element(doc, 'p', null, 'legend-ghost');
    mark.textContent = t('ch08.ghostMark', {
      params: { value: formatTimes(lang, ghost.mark.value, 0), count, radius },
    });
    items.push(mark);
  } else if (ghostCurve(chapter, chosen, ghost)) {
    const other = element(doc, 'p', null, 'legend-ghost');
    other.textContent = t('chapter.ghost');
    items.push(other);
  }
  return items;
}

export function natureView({ doc, t, chapter, chart, chosen, ghost, count, beyond }) {
  const view = element(doc, 'div', 'chapter-nature');
  const live = element(doc, 'div', 'ch08-live', 'visually-hidden');
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  const { radius } = chapter.prediction.axis.params;
  view.append(
    countRow(doc, t, { count, beyond, radius }),
    chart.element,
    ...legends({ doc, t, chapter, chosen, ghost }),
    live,
  );
  return view;
}

function holdsParts({ doc, t, chapter, verdict, depth }) {
  const stamp = stampOf(doc, t, true);
  const wonder = element(doc, 'p');
  wonder.textContent = t(`${chapter.id}.wonder`);
  const wonderMore = moreButton({ doc, t, paragraph: wonder, key: `${chapter.id}.wonder`, depth: depth() });
  const expected = element(doc, 'p', `${chapter.id}-expected`);
  expected.textContent = t(`${chapter.id}.expected`, {
    params: { expected: verdict.expected, count: verdict.count, radius: verdict.radius },
  });
  const modern = element(doc, 'p', `${chapter.id}-modern`);
  modern.textContent = t(chapter.modern.key);
  const modernMore = moreButton({ doc, t, paragraph: modern, key: chapter.modern.key, depth: depth() });
  return [stamp, wonder, wonderMore, expected, modern, modernMore];
}

function gapParts({ doc, t, chapter, chosen, verdict }) {
  const lang = doc.documentElement.lang;
  const stamp = stampOf(doc, t, false);
  const gap = element(doc, 'p', 'chapter-gap');
  gap.textContent = t(`${chapter.id}.gap.${chosen.id}`, {
    params: {
      beyond: verdict.beyond,
      count: verdict.count,
      radius: verdict.radius,
      within: verdict.within,
      orbit: formatTimes(lang, verdict.orbit, GAP_DECIMALS),
      percent: formatNumber(lang, verdict.fraction, { style: 'percent', maximumFractionDigits: 0 }),
    },
  });
  const hint = element(doc, 'p');
  hint.textContent = t(`${chapter.id}.hint.${chosen.id}`);
  return [stamp, gap, hint];
}

export function verdictView({ doc, t, chapter, chart, chosen, ghost, verdict, depth }) {
  const view = element(doc, 'div');
  const line = outcomeLine({ doc, t, chapter, outcome: verdict.outcome });
  const [stamp, ...rest] = verdict.holds
    ? holdsParts({ doc, t, chapter, verdict, depth })
    : gapParts({ doc, t, chapter, chosen, verdict });
  view.append(chart.element, ...legends({ doc, t, chapter, chosen, ghost }));
  view.append(verdictLabel(doc, t, chosen), stamp, ...(line ? [line] : []), ...rest);
  return view;
}
