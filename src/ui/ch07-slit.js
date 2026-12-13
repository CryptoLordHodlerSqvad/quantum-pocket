import { formatNumber } from '../i18n/format.js';
import { niceTicks, svgElement } from './chart.js';

const LEFT = 16;
const WIDTH = 288;
const RIGHT = LEFT + WIDTH;
const DOT_TOP = 12;
const DOT_BOTTOM = 132;
const SCREEN_Y = 140;
const TICK_END = 145;
const TICK_LABEL_Y = 160;
const TICK_STEP_MM = 10;

function toX(value, halfWidthMm) {
  return LEFT + ((value + halfWidthMm) / (2 * halfWidthMm)) * WIDTH;
}

function tick(doc, lang, halfWidthMm, value) {
  const x = toX(value, halfWidthMm).toFixed(1);
  const group = svgElement(doc, 'g');
  const mark = svgElement(doc, 'line', {
    class: 'ch07-axis',
    x1: x,
    y1: SCREEN_Y,
    x2: x,
    y2: TICK_END,
  });
  const label = svgElement(doc, 'text', {
    x,
    y: TICK_LABEL_Y,
    'text-anchor': 'middle',
  });
  label.textContent = formatNumber(lang, value);
  group.append(mark, label);
  return group;
}

function dot(doc, halfWidthMm, { x, y }) {
  return svgElement(doc, 'circle', {
    class: 'ch07-dot',
    r: 2,
    cx: toX(x, halfWidthMm).toFixed(1),
    cy: (DOT_BOTTOM - y * (DOT_BOTTOM - DOT_TOP)).toFixed(1),
  });
}

export function slitDrawing(doc, lang, halfWidthMm, hits) {
  const svg = svgElement(doc, 'svg', {
    viewBox: '0 0 320 170',
    class: 'ch07-drawing',
    'aria-hidden': 'true',
  });
  svg.append(
    svgElement(doc, 'line', {
      class: 'ch07-axis',
      x1: LEFT,
      y1: SCREEN_Y,
      x2: RIGHT,
      y2: SCREEN_Y,
    }),
    ...niceTicks(-halfWidthMm, halfWidthMm, TICK_STEP_MM).map((value) =>
      tick(doc, lang, halfWidthMm, value),
    ),
    ...hits.map((hit) => dot(doc, halfWidthMm, hit)),
  );
  return svg;
}
