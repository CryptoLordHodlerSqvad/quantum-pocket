import { svgElement } from './chart.js';
import { element } from './chapter-views.js';
import { formatNumber } from '../i18n/format.js';
import { formatTimes } from './predict-axis.js';

const MARK = 6;
const MARK_HEIGHT = 10;
const ERROR_INSET = 5;

const SHOWN_AT = ['enthusiast', 'researcher'];

export function historicalPoints(chapter, depth) {
  if (!SHOWN_AT.includes(depth)) return [];
  return chapter.historical?.points ?? [];
}

function xMark(doc, chart, { value, inside }) {
  const x = chart.toX(value);
  const { top } = chart.plot;
  const base = inside === true ? top : top - MARK_HEIGHT;
  const tip = inside === true ? top + MARK_HEIGHT : top;
  return svgElement(doc, 'polygon', {
    points: `${x - MARK},${base} ${x + MARK},${base} ${x},${tip}`,
  });
}

function yMark(doc, chart, { value }) {
  const { left } = chart.plot;
  const y = chart.toY(value);
  return svgElement(doc, 'polygon', {
    points: `${left},${y} ${left + MARK_HEIGHT},${y - MARK} ${left + MARK_HEIGHT},${y + MARK}`,
  });
}

function pointMark(doc, chart, { x, value }) {
  const px = chart.toX(x);
  const py = chart.toY(value);
  return svgElement(doc, 'polygon', {
    points: `${px - MARK},${py - MARK_HEIGHT} ${px + MARK},${py - MARK_HEIGHT} ${px},${py}`,
  });
}

const MARKS = { x: xMark, y: yMark, point: pointMark };

function errorLine(doc, chart, { axis, value, uncertainty }) {
  const low = value - uncertainty;
  const high = value + uncertainty;
  if (axis === 'x') {
    const y = chart.plot.top - ERROR_INSET;
    const attributes = { x1: chart.toX(low), y1: y, x2: chart.toX(high), y2: y };
    return svgElement(doc, 'line', { ...attributes, class: 'chart-historical-error' });
  }
  const x = chart.plot.left + ERROR_INSET;
  const attributes = { x1: x, y1: chart.toY(low), x2: x, y2: chart.toY(high) };
  return svgElement(doc, 'line', { ...attributes, class: 'chart-historical-error' });
}

function markGroup(doc, chart, point) {
  const group = svgElement(doc, 'g', {
    class: 'chart-historical',
    'data-historical': point.id,
    'data-value': String(point.value),
    'data-axis': point.axis,
  });
  group.append(MARKS[point.axis](doc, chart, point));
  if (point.axis !== 'point' && typeof point.uncertainty === 'number') {
    group.append(errorLine(doc, chart, point));
  }
  return group;
}

function isDrawn(chart, id) {
  return chart.element.querySelector(`[data-historical="${id}"]`) !== null;
}

export function drawHistorical(chart, points) {
  const doc = chart.element.ownerDocument;
  for (const point of points) {
    if (!isDrawn(chart, point.id)) chart.element.append(markGroup(doc, chart, point));
  }
}

function legendParams(lang, { value, uncertainty, decimals, at, source }) {
  const params = {
    value: formatTimes(lang, value, decimals),
    authors: source.authors,
    journal: source.journal,
    pages: source.pages,
    volume: String(source.volume),
    year: String(source.year),
    ...Object.fromEntries(Object.entries(at).map(([name, v]) => [name, formatNumber(lang, v)])),
  };
  if (typeof uncertainty === 'number') params.error = formatTimes(lang, uncertainty, decimals);
  return params;
}

export function historicalLegends({ doc, t, chapter, points, depth }) {
  const lang = doc.documentElement.lang;
  return points.map((point) => {
    const legend = element(doc, 'p', null, 'legend-historical');
    legend.setAttribute('data-axis', point.axis);
    legend.textContent = t(`${chapter.id}.historical`, {
      depth,
      params: legendParams(lang, point),
    });
    return legend;
  });
}
