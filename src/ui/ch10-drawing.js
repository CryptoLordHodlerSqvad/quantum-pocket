import { formatNumber } from '../i18n/format.js';
import { svgElement } from './chart.js';

const SOURCE_X = 160;
const BEAM_Y = 56;
const LEFT_X = 60;
const RIGHT_X = 260;
const RADIUS = 34;
const GAUGE_Y = 150;
const GAUGE_LEFT = 20;
const GAUGE_RIGHT = 300;
const GAUGE_MIN = -3;
const GAUGE_MAX = 3;
const WALL_HALF = 16;
const TICK_LABEL_Y = 178;
const CRACK = [
  [-6, -14],
  [3, -4],
  [-3, 4],
  [6, 14],
];

export function toGauge(S) {
  return GAUGE_LEFT + ((S - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN)) * (GAUGE_RIGHT - GAUGE_LEFT);
}

export function settingLine(cx, deg) {
  const cos = Math.cos((deg * Math.PI) / 180);
  const sin = Math.sin((deg * Math.PI) / 180);
  return {
    x1: cx - RADIUS * cos,
    y1: BEAM_Y + RADIUS * sin,
    x2: cx + RADIUS * cos,
    y2: BEAM_Y - RADIUS * sin,
  };
}

function settingNode(doc, cx, deg, className) {
  const { x1, y1, x2, y2 } = settingLine(cx, deg);
  return svgElement(doc, 'line', {
    class: className,
    x1: x1.toFixed(1),
    y1: y1.toFixed(1),
    x2: x2.toFixed(1),
    y2: y2.toFixed(1),
  });
}

function sideNodes(doc, cx, deg, secondDeg) {
  return [
    svgElement(doc, 'circle', { class: 'ch10-polarizer', cx, cy: BEAM_Y, r: RADIUS }),
    settingNode(doc, cx, deg, 'ch10-setting'),
    settingNode(doc, cx, deg + secondDeg, 'ch10-setting second'),
  ];
}

function tickLabel(doc, lang, value) {
  const label = svgElement(doc, 'text', {
    x: toGauge(value).toFixed(1),
    y: TICK_LABEL_Y,
    'text-anchor': 'middle',
  });
  label.textContent = formatNumber(lang, value);
  return label;
}

function wallNode(doc, S) {
  const x = toGauge(S).toFixed(1);
  return svgElement(doc, 'line', {
    class: 'ch10-wall',
    x1: x,
    y1: GAUGE_Y - WALL_HALF,
    x2: x,
    y2: GAUGE_Y + WALL_HALF,
  });
}

function crackNode(doc, S, wall) {
  const cx = toGauge(Math.sign(S) * wall);
  const points = CRACK.map(([dx, dy]) => `${(cx + dx).toFixed(1)},${GAUGE_Y + dy}`).join(' ');
  return svgElement(doc, 'polyline', { class: 'ch10-crack', points });
}

export function bellDrawing(doc, lang, { a, b, secondDeg, S, wall }) {
  const ticks = [];
  for (let value = GAUGE_MIN; value <= GAUGE_MAX; value += 1) {
    ticks.push(tickLabel(doc, lang, value));
  }
  const svg = svgElement(doc, 'svg', {
    viewBox: '0 0 320 190',
    class: 'ch10-drawing',
    'aria-hidden': 'true',
  });
  svg.append(
    svgElement(doc, 'line', {
      class: 'ch10-beam',
      x1: LEFT_X,
      y1: BEAM_Y,
      x2: RIGHT_X,
      y2: BEAM_Y,
    }),
    svgElement(doc, 'circle', { class: 'ch10-source', r: 8, cx: SOURCE_X, cy: BEAM_Y }),
    ...sideNodes(doc, LEFT_X, a, secondDeg),
    ...sideNodes(doc, RIGHT_X, b, secondDeg),
    svgElement(doc, 'line', {
      class: 'ch10-gauge',
      x1: GAUGE_LEFT,
      y1: GAUGE_Y,
      x2: GAUGE_RIGHT,
      y2: GAUGE_Y,
    }),
    ...ticks,
    wallNode(doc, -wall),
    wallNode(doc, wall),
  );
  if (Math.abs(S) > wall + 1e-9) svg.append(crackNode(doc, S, wall));
  svg.append(
    svgElement(doc, 'circle', {
      class: 'ch10-value',
      r: 6,
      cx: toGauge(S).toFixed(1),
      cy: GAUGE_Y,
    }),
  );
  return svg;
}
