import { svgElement } from './chart.js';

export const ARMS_SIZE = 120;
export const ARM_RADIUS = 44;
export const HEAD_LENGTH = 10;
export const HEAD_HALF = 6;
const CENTRE = ARMS_SIZE / 2;

const pt = ({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`;

function head(tip, u, n, sign) {
  const barb = (across) => ({
    x: tip.x + sign * HEAD_LENGTH * u.x + across * n.x,
    y: tip.y + sign * HEAD_LENGTH * u.y + across * n.y,
  });
  return `M${pt(barb(HEAD_HALF))}L${pt(tip)}L${pt(barb(-HEAD_HALF))}`;
}

export function armPath(angleDeg) {
  const theta = (angleDeg * Math.PI) / 180;
  const u = { x: Math.sin(theta), y: -Math.cos(theta) };
  const n = { x: Math.cos(theta), y: Math.sin(theta) };
  const centre = { x: CENTRE, y: CENTRE };
  const along = (base, k) => ({ x: base.x + k * u.x, y: base.y + k * u.y });
  const e1 = along(centre, ARM_RADIUS);
  const e2 = along(centre, -ARM_RADIUS);
  return `M${pt(e2)}L${pt(e1)}${head(e1, u, n, -1)}${head(e2, u, n, 1)}`;
}

export function armsDrawing(doc, angleDeg) {
  const svg = svgElement(doc, 'svg', {
    viewBox: `0 0 ${ARMS_SIZE} ${ARMS_SIZE}`,
    class: 'ch11-arms',
    'aria-hidden': 'true',
  });
  svg.append(
    svgElement(doc, 'path', { class: 'ch11-arm a', d: armPath(0) }),
    svgElement(doc, 'path', { class: 'ch11-arm b', d: armPath(angleDeg) }),
    svgElement(doc, 'circle', { class: 'ch11-centre', cx: CENTRE, cy: CENTRE, r: 3 }),
  );
  return svg;
}

export function setArms(svg, angleDeg) {
  svg.querySelector('.ch11-arm.b').setAttribute('d', armPath(angleDeg));
}
