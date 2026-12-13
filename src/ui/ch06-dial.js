import { DEG } from '../chapters/ch06.js';
import { svgElement } from './chart.js';

const CENTRE = { x: 48, y: 48 };
const ARM_RADIUS = 40;
const TICK_RADII = { inner: 36, outer: 44 };

function point(radius, deg) {
  const angle = deg * DEG;
  return {
    x: (CENTRE.x + radius * Math.cos(angle)).toFixed(1),
    y: (CENTRE.y - radius * Math.sin(angle)).toFixed(1),
  };
}

function tick(doc, deg) {
  const from = point(TICK_RADII.inner, deg);
  const to = point(TICK_RADII.outer, deg);
  return svgElement(doc, 'line', {
    x1: from.x,
    y1: from.y,
    x2: to.x,
    y2: to.y,
    class: 'ch06-tick',
  });
}

export function createDial(doc, marked) {
  const arm = svgElement(doc, 'line', {
    x1: CENTRE.x,
    y1: CENTRE.y,
    class: 'ch06-arm',
  });
  const head = svgElement(doc, 'circle', { r: 4, class: 'ch06-head' });
  const element = svgElement(doc, 'svg', {
    viewBox: '0 0 96 56',
    class: 'ch06-dial',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  element.append(
    svgElement(doc, 'line', { x1: 4, y1: 48, x2: 48, y2: 48, class: 'ch06-beam' }),
    svgElement(doc, 'line', { x1: 48, y1: 48, x2: 92, y2: 48, class: 'ch06-forward' }),
    svgElement(doc, 'path', { d: 'M8 48 A40 40 0 0 1 88 48', class: 'ch06-ring' }),
    ...marked.map((deg) => tick(doc, deg)),
    svgElement(doc, 'rect', { x: 44, y: 44, width: 8, height: 8, class: 'ch06-block' }),
    arm,
    head,
  );

  function place(angleDeg) {
    const end = point(ARM_RADIUS, angleDeg);
    arm.setAttribute('x2', end.x);
    arm.setAttribute('y2', end.y);
    head.setAttribute('cx', end.x);
    head.setAttribute('cy', end.y);
  }

  return { element, place };
}
