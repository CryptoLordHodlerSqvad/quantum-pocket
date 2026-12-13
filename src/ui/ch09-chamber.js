import { svgElement } from './chart.js';
import { VIEW_HALF_CM } from '../chapters/ch09.js';
import { chamberRadiusCm, plateHalfCm } from '../chapters/ch09-track.js';

export const SCALE = 20;
export const SIZE = 2 * VIEW_HALF_CM * SCALE;
export const FIELD_STEP_CM = 2;
export const FIELD_REACH_CM = 6.2;
export const CROSS_CM = 0.18;
export const DROP_RADIUS = 1.4;

const CENTRE = SIZE / 2;
const CROSS = CROSS_CM * SCALE;
const PLATE_EDGE_CM = 7;
const FIELD_STEPS = Math.floor(FIELD_REACH_CM / FIELD_STEP_CM);
const FIELD_TICKS = Array.from(
  { length: 2 * FIELD_STEPS + 1 },
  (_, i) => (i - FIELD_STEPS) * FIELD_STEP_CM,
);

export function toSvg({ x, y }) {
  return { x: (x + VIEW_HALF_CM) * SCALE, y: (VIEW_HALF_CM - y) * SCALE };
}

export function pointsAttr(points) {
  return points
    .map(toSvg)
    .map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`)
    .join(' ');
}

function crossLine(doc, { x, y }) {
  return svgElement(doc, 'line', {
    x1: x - CROSS,
    y1: y - CROSS,
    x2: x + CROSS,
    y2: y + CROSS,
  });
}

function crossBar(doc, { x, y }) {
  return svgElement(doc, 'line', {
    x1: x - CROSS,
    y1: y + CROSS,
    x2: x + CROSS,
    y2: y - CROSS,
  });
}

function fieldGroup(doc) {
  const group = svgElement(doc, 'g', { class: 'ch09-field' });
  for (const x of FIELD_TICKS) {
    for (const y of FIELD_TICKS) {
      if (Math.hypot(x, y) > FIELD_REACH_CM) continue;
      const centre = toSvg({ x, y });
      group.append(crossLine(doc, centre), crossBar(doc, centre));
    }
  }
  return group;
}

function plateRect(doc, chapter, clipId) {
  const half = plateHalfCm(chapter);
  const corner = toSvg({ x: -PLATE_EDGE_CM, y: half });
  return svgElement(doc, 'rect', {
    x: corner.x,
    y: corner.y,
    width: 2 * PLATE_EDGE_CM * SCALE,
    height: 2 * half * SCALE,
    class: 'ch09-plate',
    'clip-path': `url(#${clipId})`,
  });
}

function dropCircle(doc, point) {
  const { x, y } = toSvg(point);
  return svgElement(doc, 'circle', { cx: x, cy: y, r: DROP_RADIUS, class: 'ch09-drop' });
}

export function createChamber(doc, chapter, { id, plate = true }) {
  const clipId = `${id}-clip`;
  const radius = chamberRadiusCm(chapter) * SCALE;
  const element = svgElement(doc, 'svg', {
    id,
    class: 'ch09-view',
    viewBox: `0 0 ${SIZE} ${SIZE}`,
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const clip = svgElement(doc, 'clipPath', { id: clipId });
  clip.append(svgElement(doc, 'circle', { cx: CENTRE, cy: CENTRE, r: radius }));
  const dropGroup = svgElement(doc, 'g', { class: 'ch09-drops' });
  const lineGroup = svgElement(doc, 'g', { class: 'ch09-lines' });
  const lines = new Map();
  element.append(
    clip,
    svgElement(doc, 'circle', { cx: CENTRE, cy: CENTRE, r: radius, class: 'ch09-chamber' }),
    fieldGroup(doc),
  );
  if (plate) element.append(plateRect(doc, chapter, clipId));
  element.append(lineGroup, dropGroup);

  function drops(points) {
    dropGroup.replaceChildren(...points.map((point) => dropCircle(doc, point)));
  }

  function line(name, points, className) {
    if (!lines.has(name)) {
      const node = svgElement(doc, 'polyline', { 'data-line': name });
      lines.set(name, node);
      lineGroup.append(node);
    }
    const node = lines.get(name);
    node.setAttribute('points', pointsAttr(points));
    node.setAttribute('class', className);
  }

  function clearLines() {
    lineGroup.replaceChildren();
    lines.clear();
  }

  return Object.freeze({ element, drops, line, clearLines });
}
